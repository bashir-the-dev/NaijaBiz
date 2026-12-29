import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { INPUT_CLASS, PageHeader, SELECT_CLASS } from '../components/ui';
import { useStore } from '../context/StoreContext';
import type { ExpenseCategory } from '../types';
import { formatNaira, getTodayIso } from '../utils/format';

const CATEGORIES: ExpenseCategory[] = [
  'Transportation',
  'Electricity',
  'Rent',
  'Staff salaries',
  'Restocking',
  'Maintenance',
  'Other',
];

const BAR_COLORS: Record<string, string> = {
  Restocking: 'bg-primary',
  'Staff salaries': 'bg-secondary',
  Electricity: 'bg-warning',
  Transportation: 'bg-accent',
  Maintenance: 'bg-outline',
  Rent: 'bg-primary/70',
  Other: 'bg-outline',
};

export function ExpensesPage() {
  const { data, addExpense, deleteExpense, todayExpensesTotal } = useStore();

  const [category, setCategory] = useState<ExpenseCategory>('Transportation');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isoDate, setIsoDate] = useState(getTodayIso());
  const [filterCat, setFilterCat] = useState<'All' | ExpenseCategory>('All');
  const [formError, setFormError] = useState('');

  const totalMonth = useMemo(
    () => data.expenses.reduce((acc, e) => acc + e.amount, 0),
    [data.expenses]
  );

  const breakdown = useMemo(() => {
    const totals = new Map<string, number>();
    data.expenses.forEach((e) => {
      totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
    });
    return Array.from(totals.entries())
      .map(([cat, value]) => ({
        category: cat as ExpenseCategory,
        value,
        pct: totalMonth > 0 ? Math.round((value / totalMonth) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);
  }, [data.expenses, totalMonth]);

  const topCategory = breakdown[0] ?? { category: 'Restocking', pct: 0, value: 0 };

  const visibleExpenses = useMemo(() => {
    if (filterCat === 'All') return data.expenses;
    return data.expenses.filter((e) => e.category === filterCat);
  }, [data.expenses, filterCat]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!numeric || numeric <= 0) {
      setFormError('Enter an amount greater than ₦0.');
      return;
    }
    if (!description.trim()) {
      setFormError('Add a short description for this expense.');
      return;
    }
    setFormError('');
    addExpense({
      category,
      amount: numeric,
      description: description.trim(),
      isoDate,
    });
    setAmount('');
    setDescription('');
  };

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Expenses Management"
        subtitle="Log shop running costs from fuel and electricity to restocking and staff salaries."
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Summary + Breakdown + Table */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <article className="bg-surface border border-outline-variant rounded-xl p-5 shadow-sm">
              <span className="text-xs font-medium text-on-surface-variant">
                Total Expenses (This Month)
              </span>
              <p className="text-3xl font-bold text-on-surface tabular-nums mt-1.5">
                {formatNaira(totalMonth)}
              </p>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {formatNaira(todayExpensesTotal)} recorded today
              </span>
            </article>
            <article className="bg-surface border border-outline-variant rounded-xl p-5 shadow-sm">
              <span className="text-xs font-medium text-on-surface-variant">
                Top Expense Category
              </span>
              <p className="text-3xl font-bold text-on-surface mt-1.5">{topCategory.category}</p>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {topCategory.pct}% of total spend
              </span>
            </article>
          </div>

          {/* Expense Breakdown Chart (click bar to filter table) */}
          <div className="bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h3 className="text-[15px] font-semibold text-on-surface">
                Expense Breakdown by Category
              </h3>
              {filterCat !== 'All' && (
                <button
                  type="button"
                  onClick={() => setFilterCat('All')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Show all ({data.expenses.length})
                </button>
              )}
            </div>
            <div className="flex flex-col gap-2">
              {breakdown.map((row) => {
                const active = filterCat === row.category;
                return (
                  <button
                    key={row.category}
                    type="button"
                    onClick={() => setFilterCat(active ? 'All' : row.category)}
                    className={`flex items-center gap-3 sm:gap-4 rounded-lg px-2 py-1.5 text-left transition-colors ${
                      active ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    <span className="w-28 text-xs font-medium text-on-surface shrink-0 truncate">
                      {row.category}
                    </span>
                    <div className="flex-1 h-3 bg-surface-container rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${BAR_COLORS[row.category] || 'bg-primary'}`}
                        style={{ width: `${Math.max(4, row.pct)}%` }}
                      />
                    </div>
                    <span className="w-24 text-right text-xs font-semibold text-on-surface tabular-nums shrink-0">
                      {formatNaira(row.value)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Recent Expenses Table */}
          <div className="bg-surface border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-4 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[15px] font-semibold text-on-surface">Recent Expenses</h3>
              <select
                aria-label="Filter expenses by category"
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value as 'All' | ExpenseCategory)}
                className={`${SELECT_CLASS} text-xs py-1.5`}
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Description
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Category
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Date</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Remove
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {visibleExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-surface-container-low transition-colors">
                    <td className="px-4 py-3 text-sm font-medium text-on-surface">
                      {exp.description}
                    </td>
                    <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                      {exp.category}
                    </td>
                    <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                      {exp.dateLabel}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-on-surface text-right tabular-nums whitespace-nowrap">
                      {formatNaira(exp.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        aria-label={`Delete ${exp.description}`}
                        className="p-1.5 text-on-surface-variant hover:text-on-error-container rounded-lg hover:bg-error-container/50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
                {visibleExpenses.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-sm text-on-surface-variant"
                    >
                      <p>No expenses recorded under this category yet.</p>
                      <button
                        type="button"
                        onClick={() => setFilterCat('All')}
                        className="mt-2 text-xs font-semibold text-primary hover:underline"
                      >
                        Show all expenses
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Add Expense Form */}
        <aside className="lg:col-span-4 bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-4 sticky top-20">
          <h3 className="text-[15px] font-semibold text-on-surface">Add New Expense</h3>
          {formError && (
            <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
              {formError}
            </div>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className={INPUT_CLASS}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Amount (₦)</span>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 15000"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Delivery bus from Mushin"
                className={INPUT_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Date</span>
              <input
                type="date"
                value={isoDate}
                onChange={(e) => setIsoDate(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <button
              type="submit"
              className="w-full bg-primary text-on-primary hover:bg-secondary px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
            >
              Save Expense
            </button>
          </form>
        </aside>
      </section>
    </main>
  );
}
