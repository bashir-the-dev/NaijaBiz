import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Bot,
  ChevronRight,
  Clock,
  Package,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard, PageHeader } from '../components/ui';
import { useStore } from '../context/StoreContext';
import { formatNaira } from '../utils/format';

const QUICK_STARTERS = [
  'How much did I sell today?',
  'Abeg, record 3 cartons Indomie at ₦12,000',
  'Which products are running low?',
];

export function DashboardPage() {
  const {
    data,
    navigate,
    todaySalesTotal,
    todayExpensesTotal,
    estimatedNetPosition,
    lowStockProducts,
    outOfStockProducts,
    chart7Day,
    bestSellers,
    selectConversation,
  } = useStore();

  const [quickPrompt, setQuickPrompt] = useState('');
  const firstName = data.profile.ownerName.split(' ')[0] || 'Bashir';
  const lowCount = lowStockProducts.length + outOfStockProducts.length;

  const recentConfirmed = useMemo(
    () => data.sales.filter((s) => s.status === 'Confirmed').slice(0, 4),
    [data.sales]
  );

  const pendingDraftConv = useMemo(
    () => data.conversations.find((c) => c.messages.some((m) => m.draft?.status === 'draft')),
    [data.conversations]
  );

  const leadObservation = data.observations[0] ?? {
    title: 'Indomie sales momentum',
    body: 'Indomie sales increased compared with the previous period. Keep popular sizes stocked before weekend rush.',
  };

  const maxBestSellerRevenue = useMemo(
    () => Math.max(1, ...bestSellers.map((b) => b.revenue)),
    [bestSellers]
  );

  const lowHighlightNames = useMemo(() => {
    const combined = [...outOfStockProducts, ...lowStockProducts].slice(0, 2);
    if (combined.length === 0) return 'All tracked items are well above your alert threshold.';
    return `${combined.map((p) => p.name.split('(')[0].trim()).join(' and ')} are below your ${data.profile.lowStockThreshold}-unit threshold.`;
  }, [outOfStockProducts, lowStockProducts, data.profile.lowStockThreshold]);

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) {
      navigate('ai-assistant');
      return;
    }
    setQuickPrompt('');
    navigate('ai-assistant', { aiPrompt: trimmed });
  };

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      {/* Welcome + Prominent AI Input */}
      <section className="flex flex-col gap-3.5">
        <PageHeader
          title={`Good morning, ${firstName}`}
          subtitle="Here’s what’s happening with your business today."
          actions={
            <button
              type="button"
              onClick={() => navigate('sales')}
              className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Record New Sale</span>
            </button>
          }
        />

        {/* Prominent AI Prompt Bar */}
        <div className="bg-surface border border-primary/40 rounded-2xl p-2.5 shadow-[0_4px_20px_-8px_rgba(8,116,67,0.16)] flex flex-col gap-2">
          <form onSubmit={handleQuickAsk} className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-lg bg-primary-container text-primary inline-flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </span>
            <input
              type="text"
              aria-label="Ask NaijaBiz AI anything about your business"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder={
                data.profile.language === 'Pidgin'
                  ? 'Ask NaijaBiz for Pidgin (e.g. "How much I sell today?")...'
                  : 'Ask NaijaBiz anything about your business (English or Pidgin)...'
              }
              className="flex-1 min-w-0 border-0 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
            <button
              type="submit"
              className="bg-primary text-on-primary hover:bg-secondary px-4 py-2 rounded-lg text-sm font-semibold shrink-0 whitespace-nowrap transition-colors"
            >
              Ask AI
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5 px-1 pt-1 border-t border-outline-variant/60">
            <span className="text-[11px] font-medium text-on-surface-variant mr-1">Try asking:</span>
            {QUICK_STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => navigate('ai-assistant', { aiPrompt: starter })}
                className="px-2.5 py-1 rounded-md bg-surface-container-low hover:bg-primary-container hover:text-on-primary-container border border-outline-variant text-xs font-medium text-on-surface transition-colors"
              >
                {starter}
              </button>
            ))}
          </div>
        </div>

        {/* Pending confirmation cue if an AI draft awaits review */}
        {pendingDraftConv && (
          <div className="bg-warning-container/75 border border-warning/35 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-on-warning-container">
            <span className="inline-flex items-center gap-2 font-medium">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                You have an AI draft waiting for confirmation in{' '}
                <strong className="font-semibold">&ldquo;{pendingDraftConv.title}&rdquo;</strong>.
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                selectConversation(pendingDraftConv.id);
                navigate('ai-assistant');
              }}
              className="font-semibold underline whitespace-nowrap"
            >
              Review &amp; Confirm →
            </button>
          </div>
        )}
      </section>

      {/* 5 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 items-stretch">
        <KpiCard
          label="Total Sales Today"
          value={formatNaira(todaySalesTotal)}
          icon={<TrendingUp className="w-4 h-4 text-primary shrink-0" />}
          meta={
            <span className="font-semibold text-on-success-container">+14.2% vs yesterday</span>
          }
        />

        <KpiCard
          label="Total Expenses Today"
          value={formatNaira(todayExpensesTotal)}
          icon={<Banknote className="w-4 h-4 text-on-surface-variant shrink-0" />}
          meta={<span className="text-on-surface-variant">Restocking &amp; transport</span>}
        />

        <KpiCard
          label="Estimated Net Position"
          value={formatNaira(estimatedNetPosition)}
          tone={estimatedNetPosition >= 0 ? 'primary' : 'warning'}
          icon={
            <Wallet
              className={`w-4 h-4 shrink-0 ${
                estimatedNetPosition >= 0 ? 'text-primary' : 'text-on-warning-container'
              }`}
            />
          }
          meta={
            <span
              className={`font-medium ${
                estimatedNetPosition >= 0 ? 'text-on-primary-container' : 'text-on-warning-container'
              }`}
            >
              Based on confirmed entries
            </span>
          }
        />

        <KpiCard
          label="Total Products"
          value={118 + data.products.length}
          icon={<Package className="w-4 h-4 text-on-surface-variant shrink-0" />}
          meta={<span className="text-on-surface-variant">Active retail SKUs</span>}
        />

        <KpiCard
          label="Low Stock Products"
          value={lowCount}
          tone={lowCount > 0 ? 'warning' : 'default'}
          icon={<AlertTriangle className="w-4 h-4 shrink-0" />}
          onClick={() =>
            navigate('inventory', {
              inventoryFilter: lowCount > 0 ? 'Low Stock' : 'All',
              inventoryQuery: '',
            })
          }
          meta={<span className="font-semibold underline">Review items →</span>}
        />
      </section>

      {/* Charts & AI Insights */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 bg-surface border border-outline-variant rounded-2xl p-5 lg:p-6 shadow-[0_1px_2px_rgba(19,32,26,0.04)] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-on-surface">
                Sales &amp; Expense Performance (Last 7 Days)
              </h3>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Daily confirmed Naira inflow vs recorded expenses
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />
                Sales
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-warning inline-block" />
                Expenses
              </span>
            </div>
          </div>

          <div className="w-full h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart7Day} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#087443" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#087443" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#DFE7E2" vertical={false} />
                <XAxis
                  dataKey="day"
                  axisLine={{ stroke: '#DFE7E2' }}
                  tickLine={false}
                  tick={{ fill: '#5B6B63', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5B6B63', fontSize: 11 }}
                  tickFormatter={(v) => `₦${Math.round(v / 1000)}k`}
                  width={54}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const salesVal = Number(payload.find((p) => p.dataKey === 'sales')?.value ?? 0);
                    const expVal = Number(payload.find((p) => p.dataKey === 'expenses')?.value ?? 0);
                    return (
                      <div className="bg-surface border border-outline-variant rounded-xl px-3.5 py-2.5 shadow-md text-xs flex flex-col gap-1">
                        <p className="font-semibold text-on-surface">{label}</p>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Sales</span>
                          <span className="font-semibold text-primary">{formatNaira(salesVal)}</span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-on-surface-variant">Expenses</span>
                          <span className="font-semibold text-on-warning-container">
                            {formatNaira(expVal)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums pt-1 border-t border-outline-variant">
                          <span className="text-on-surface-variant">Daily Net</span>
                          <span className="font-bold text-on-surface">
                            {formatNaira(salesVal - expVal)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Sales"
                  stroke="#087443"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#salesAreaFill)"
                  dot={{ r: 3.5, fill: '#087443', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#22C55E', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  fill="transparent"
                  dot={{ r: 3, fill: '#F59E0B', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Business Insights */}
        <aside className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-5 lg:p-6 shadow-[0_1px_2px_rgba(19,32,26,0.04)] flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-on-surface">AI Business Insights</h3>
              <span className="text-xs font-medium text-on-primary-container">Estimate</span>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-3.5">
              <p className="text-xs font-semibold text-on-surface">{leadObservation.title}</p>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                {leadObservation.body}
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate('inventory', {
                  inventoryFilter: outOfStockProducts.length > 0 ? 'Out of Stock' : 'Low Stock',
                  inventoryQuery: '',
                })
              }
              className="bg-warning-container/75 border border-warning/35 rounded-xl p-3.5 text-left hover:border-warning transition-colors"
            >
              <p className="text-xs font-semibold text-on-warning-container">
                {lowCount} items running low or out →
              </p>
              <p className="text-xs text-on-warning-container mt-1 leading-relaxed">
                {lowHighlightNames}
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className="w-full inline-flex items-center justify-center bg-primary-container text-on-primary-container hover:bg-secondary-container px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          >
            Open AI Assistant →
          </button>
        </aside>
      </section>

      {/* Recent Transactions & Best-Selling Products */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-surface border border-outline-variant rounded-2xl shadow-[0_1px_2px_rgba(19,32,26,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-on-surface">
              Recent Confirmed Transactions
            </h3>
            <button
              type="button"
              onClick={() => navigate('sales', { salesQuery: '' })}
              className="text-xs font-semibold text-primary hover:underline"
            >
              View all
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">ID</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Product
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Method
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Amount
                  </th>
                  <th className="w-8 px-2" aria-hidden="true" />
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {recentConfirmed.map((txn) => (
                  <tr
                    key={txn.id}
                    tabIndex={0}
                    onClick={() => navigate('sales', { salesQuery: txn.id })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigate('sales', { salesQuery: txn.id });
                      }
                    }}
                    className="hover:bg-surface-container-low transition-colors cursor-pointer group"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                      {txn.id}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-on-surface">
                      {txn.productName}{' '}
                      <span className="text-on-surface-variant text-xs font-normal">
                        ({txn.quantity} {txn.unit})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                      {txn.paymentMethod}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface text-right tabular-nums whitespace-nowrap">
                      {formatNaira(txn.total)}
                    </td>
                    <td className="px-2 py-3 text-right text-on-surface-variant group-hover:text-primary transition-colors">
                      <ChevronRight className="w-4 h-4 inline-block" aria-hidden="true" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Best-Selling Products */}
        <div className="lg:col-span-4 bg-surface border border-outline-variant rounded-2xl p-5 shadow-[0_1px_2px_rgba(19,32,26,0.04)] flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-on-surface">Best-Selling Products</h3>
            <button
              type="button"
              onClick={() => navigate('analytics')}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Analytics
            </button>
          </div>
          <div className="divide-y divide-outline-variant">
            {bestSellers.map((item) => {
              const barWidth = Math.max(12, Math.round((item.revenue / maxBestSellerRevenue) * 100));
              return (
                <div key={item.name} className="py-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{item.name}</p>
                      <p className="text-xs text-on-surface-variant tabular-nums">{item.detail}</p>
                    </div>
                    <span className="text-sm font-semibold text-on-surface tabular-nums shrink-0">
                      {formatNaira(item.revenue)}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary/80 transition-all duration-300"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
