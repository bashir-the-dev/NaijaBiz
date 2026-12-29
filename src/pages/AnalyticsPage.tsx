import React, { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard, PageHeader } from '../components/ui';
import { BASELINE_TODAY_EXPENSES, BASELINE_TODAY_SALES, INITIAL_WEEKLY_ANALYTICS } from '../data/seed';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../utils/format';

type PeriodKey = keyof typeof INITIAL_WEEKLY_ANALYTICS;

export function AnalyticsPage() {
  const {
    data,
    totalStockValue,
    todaySalesTotal,
    todayExpensesTotal,
    buildAiContext,
    setObservations,
    showToast,
  } = useStore();
  const [period, setPeriod] = useState<PeriodKey>('December 2026');
  const [loadingInsights, setLoadingInsights] = useState(false);

  const selected = INITIAL_WEEKLY_ANALYTICS[period];
  const deltaToday = Math.max(0, todaySalesTotal - BASELINE_TODAY_SALES);
  const deltaExpensesToday = Math.max(0, todayExpensesTotal - BASELINE_TODAY_EXPENSES);
  const revenue = selected.revenueBase + deltaToday;
  const expenses = selected.expensesBase + deltaExpensesToday;
  const profitEst = selected.profitBase + Math.round(deltaToday * 0.25) - deltaExpensesToday;
  const expenseRatio = ((expenses / Math.max(1, revenue)) * 100).toFixed(1);

  const handleRefreshInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeContext: buildAiContext(), period }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json?.error || 'Could not refresh AI insights.', 'error');
      } else if (Array.isArray(json.observations) && json.observations.length > 0) {
        setObservations(json.observations);
        showToast('AI observations updated from live records');
      }
    } catch {
      showToast('Network error while refreshing insights.', 'error');
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Business Analytics"
        subtitle="Monthly revenue trends, profit estimates, and inventory valuation."
        actions={
          <div
            className="inline-flex items-center gap-1 p-1 bg-surface-container rounded-lg border border-outline-variant"
            role="group"
            aria-label="Analytics period"
          >
            {(['December 2026', 'Last 30 Days', 'Q4 2026'] as PeriodKey[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  period === p
                    ? 'bg-surface text-on-surface shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        }
      />

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <KpiCard
          label="Period Revenue"
          value={formatNaira(revenue)}
          meta={<span className="font-semibold text-on-success-container">{selected.vsLabel}</span>}
        />
        <KpiCard
          label="Recorded Expenses"
          value={formatNaira(expenses)}
          meta={<span className="text-on-surface-variant tabular-nums">{expenseRatio}% of revenue</span>}
        />
        <KpiCard
          label="Estimated Net Profit"
          value={formatNaira(profitEst)}
          tone={profitEst >= 0 ? 'primary' : 'warning'}
          meta={
            <span className={profitEst >= 0 ? 'text-on-primary-container' : 'text-on-warning-container'}>
              Estimate from recorded data
            </span>
          }
        />
        <KpiCard
          label="Inventory Valuation"
          value={formatNaira(totalStockValue)}
          meta={
            <span className="text-on-surface-variant tabular-nums">
              {118 + data.products.length} active SKUs
            </span>
          }
        />
      </section>

      {/* Revenue Chart & AI Observations */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[15px] font-semibold text-on-surface">
              Revenue vs Profit Estimate ({period})
            </h3>
            <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />
                Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-accent inline-block" />
                Profit Est.
              </span>
            </div>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={selected.series} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="period"
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  tickFormatter={(v) => `₦${(v / 1000000).toFixed(1)}M`}
                  width={56}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const revVal = Number(payload.find((p) => p.dataKey === 'revenue')?.value ?? 0);
                    const profVal = Number(payload.find((p) => p.dataKey === 'profit')?.value ?? 0);
                    const marginPct = revVal > 0 ? Math.round((profVal / revVal) * 100) : 0;
                    return (
                      <div className="bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 shadow-md text-xs flex flex-col gap-1">
                        <p className="font-semibold text-on-surface">{label}</p>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Revenue</span>
                          <span className="font-semibold text-primary">{formatNaira(revVal)}</span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Profit Est.</span>
                          <span className="font-semibold text-on-success-container">
                            {formatNaira(profVal)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums pt-1 border-t border-outline-variant">
                          <span className="text-on-surface-variant">Est. Margin</span>
                          <span className="font-bold text-on-surface">{marginPct}%</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="revenue" name="Revenue" fill="#087443" radius={[6, 6, 0, 0]} />
                <Bar dataKey="profit" name="Profit Est." fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <aside className="lg:col-span-4 bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-on-surface">AI Observations</h3>
              <span className="text-xs font-semibold text-on-warning-container">AI Estimate</span>
            </div>
            <p className="text-xs text-on-surface-variant">
              Observations derived from your confirmed sales and expense records:
            </p>
            {data.observations.map((obs) => (
              <div
                key={obs.title}
                className="bg-surface-container-low border border-outline-variant rounded-lg p-3.5"
              >
                <p className="text-xs font-semibold text-on-surface">{obs.title}</p>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{obs.body}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={loadingInsights}
            onClick={() => void handleRefreshInsights()}
            className="w-full inline-flex items-center justify-center gap-2 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
          >
            {loadingInsights ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{loadingInsights ? 'Analyzing store data...' : 'Refresh AI Observations'}</span>
          </button>
        </aside>
      </section>
    </main>
  );
}
