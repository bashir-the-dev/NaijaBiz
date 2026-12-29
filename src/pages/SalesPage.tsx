import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, Plus, Search, X } from 'lucide-react';
import { Modal } from '../components/Modal';
import { INPUT_CLASS, KpiCard, PageHeader, SELECT_CLASS, StatusLabel } from '../components/ui';
import { useStore } from '../context/StoreContext';
import type { PaymentMethod } from '../types';
import { downloadCsv, formatNaira, getTodayIso } from '../utils/format';

export function SalesPage() {
  const {
    data,
    todaySalesTotal,
    salesCountToday,
    averageSaleValue,
    salesQuery,
    setSalesQuery,
    addSale,
    addInvoice,
    linkSaleInvoice,
    confirmPendingSale,
    navigate,
    showToast,
  } = useStore();

  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');
  const [dateFilter, setDateFilter] = useState<'Today' | 'Last 7 Days' | 'This Month'>('This Month');

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState(data.products[0]?.id ?? '');
  const [customName, setCustomName] = useState('');
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState(data.products[0]?.sellingPrice ?? 1000);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Bank Transfer');
  const [saleStatus, setSaleStatus] = useState<'Confirmed' | 'Pending'>('Confirmed');
  const [customerName, setCustomerName] = useState('');

  const selectedProduct = useMemo(
    () => data.products.find((item) => item.id === selectedProdId),
    [data.products, selectedProdId]
  );

  const filteredSales = useMemo(() => {
    const q = salesQuery.trim().toLowerCase();
    const todayIso = getTodayIso();
    return data.sales.filter((s) => {
      if (methodFilter !== 'All' && s.paymentMethod !== methodFilter) return false;
      if (dateFilter === 'Today' && s.isoDate !== todayIso) return false;
      if (dateFilter === 'Last 7 Days' && s.isoDate < '2026-12-23') return false;
      if (q) {
        const hay = `${s.id} ${s.productName} ${s.customerName ?? ''} ${s.paymentMethod}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.sales, salesQuery, methodFilter, dateFilter]);

  const handleSelectProduct = (prodId: string) => {
    setSelectedProdId(prodId);
    const p = data.products.find((item) => item.id === prodId);
    if (p) {
      setUnitPrice(p.sellingPrice);
      setCustomName('');
    }
  };

  const handleCreateSale = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim() || selectedProduct?.name || 'General Item';
    if (!name || qty <= 0 || unitPrice <= 0) return;
    const txn = addSale({
      productName: name,
      quantity: qty,
      unit: selectedProduct?.unit || 'units',
      unitPrice,
      paymentMethod,
      customerName: customerName.trim() || undefined,
      status: saleStatus,
      source: 'manual',
    });
    showToast(`Recorded ${txn.id} (${formatNaira(txn.total)})`);
    setModalOpen(false);
    setQty(1);
    setCustomerName('');
    setSaleStatus('Confirmed');
  };

  const handleOpenReceipt = (sale: typeof data.sales[number]) => {
    if (sale.invoiceId) {
      const linked = data.invoices.find((inv) => inv.id === sale.invoiceId);
      if (linked) {
        navigate('invoices', { invoiceId: linked.id });
        return;
      }
    }
    const created = addInvoice({
      customerName: sale.customerName || 'Walk-in Customer',
      status: sale.status === 'Confirmed' ? 'Paid' : 'Unpaid',
      paymentMethod: sale.paymentMethod,
      discount: 0,
      items: [
        {
          id: `li-${Date.now()}`,
          productName: sale.productName,
          quantity: sale.quantity,
          unit: sale.unit,
          unitPrice: sale.unitPrice,
        },
      ],
    });
    linkSaleInvoice(sale.id, created.id);
    navigate('invoices', { invoiceId: created.id });
  };

  const handleExport = () => {
    downloadCsv(
      'naijabiz-sales-transactions.csv',
      ['Transaction ID', 'Product', 'Quantity', 'Unit', 'Unit Price (NGN)', 'Total (NGN)', 'Date', 'Payment Method', 'Status'],
      filteredSales.map((s) => [
        s.id,
        s.productName,
        s.quantity,
        s.unit,
        s.unitPrice,
        s.total,
        s.dateLabel,
        s.paymentMethod,
        s.status,
      ])
    );
    showToast('Exported sales ledger to CSV');
  };

  const clearFilters = () => {
    setSalesQuery('');
    setMethodFilter('All');
    setDateFilter('This Month');
  };

  const stockWarning =
    !customName.trim() && selectedProduct && selectedProduct.quantity < qty;

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Sales & Transactions"
        subtitle="Track every confirmed sale, payment method, and customer receipt."
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export Records</span>
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-secondary px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Record New Sale</span>
            </button>
          </>
        }
      />

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
        <KpiCard
          label="Total Sales Summary (Today)"
          value={formatNaira(todaySalesTotal)}
          meta={<span className="font-semibold text-on-success-container">+14.2% vs yesterday</span>}
        />
        <KpiCard
          label="Number of Transactions"
          value={salesCountToday}
          meta={
            <span className="text-on-surface-variant">
              {data.sales.filter((s) => s.source === 'ai').length + 10} recorded via AI Assistant
            </span>
          }
        />
        <KpiCard
          label="Average Transaction Value"
          value={formatNaira(averageSaleValue)}
          meta={<span className="text-on-surface-variant">Across Cash, Transfer &amp; POS</span>}
        />
      </section>

      {/* Filters */}
      <section className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none" />
          <input
            type="search"
            aria-label="Filter sales by ID or product"
            value={salesQuery}
            onChange={(e) => setSalesQuery(e.target.value)}
            placeholder="Filter by ID, product, or customer..."
            className="w-full rounded-lg border border-outline-variant bg-surface pl-9 pr-8 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          {salesQuery && (
            <button
              type="button"
              onClick={() => setSalesQuery('')}
              aria-label="Clear sales search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <select
          aria-label="Payment method filter"
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value as 'All' | PaymentMethod)}
          className={SELECT_CLASS}
        >
          <option value="All">All Payment Methods</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="POS Card">POS Card</option>
          <option value="Cash">Cash</option>
        </select>
        <select
          aria-label="Date range"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as 'Today' | 'Last 7 Days' | 'This Month')}
          className={SELECT_CLASS}
        >
          <option value="This Month">This Month</option>
          <option value="Last 7 Days">Last 7 Days</option>
          <option value="Today">Today (29 Dec 2026)</option>
        </select>
      </section>

      {/* Sales Table */}
      <section className="bg-surface border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Transaction ID
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Product
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Quantity
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap text-right">
                Unit Price
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap text-right">
                Total
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Date
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Payment
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Status
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-on-surface-variant">
                  <p>No transactions match your current filters.</p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-2 text-xs font-semibold text-primary hover:underline"
                  >
                    Clear filters
                  </button>
                </td>
              </tr>
            ) : (
              filteredSales.map((s) => (
                <tr key={s.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                    {s.id}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-on-surface whitespace-nowrap">
                    {s.productName}
                    {s.customerName && (
                      <span className="block text-[11px] font-normal text-on-surface-variant">
                        {s.customerName}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-on-surface tabular-nums whitespace-nowrap">
                    {s.quantity} {s.unit}
                  </td>
                  <td className="px-4 py-3 text-sm text-on-surface text-right tabular-nums whitespace-nowrap">
                    {formatNaira(s.unitPrice)}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-on-surface text-right tabular-nums whitespace-nowrap">
                    {formatNaira(s.total)}
                  </td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                    {s.dateLabel}
                  </td>
                  <td className="px-4 py-3 text-xs text-on-surface whitespace-nowrap">
                    {s.paymentMethod}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusLabel
                      tone={s.status === 'Confirmed' ? 'success' : 'warning'}
                      label={s.status}
                    />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      {s.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => confirmPendingSale(s.id)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Confirm
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(s)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        Receipt
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>

      {/* Record New Sale Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Record New Sale"
        subtitle="Stock levels update immediately once saved."
      >
        <form onSubmit={handleCreateSale} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Select product</span>
            <select
              value={selectedProdId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className={INPUT_CLASS}
            >
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.quantity} {p.unit} left · {formatNaira(p.sellingPrice)})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">
              Or custom item name (optional)
            </span>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Leave blank to use selected product"
              className={INPUT_CLASS}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Quantity</span>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Unit Price (₦)</span>
              <input
                type="number"
                min={1}
                value={unitPrice}
                onChange={(e) => setUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
          </div>

          {stockWarning && selectedProduct && (
            <div className="rounded-lg bg-warning-container border border-warning/30 px-3 py-2 flex items-start gap-2 text-xs text-on-warning-container">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Only <strong>{selectedProduct.quantity} {selectedProduct.unit}</strong> left in
                stock. Saving will record the sale and set remaining stock to 0.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Payment Method</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className={INPUT_CLASS}
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="POS Card">POS Card</option>
                <option value="Cash">Cash</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Payment Status</span>
              <select
                value={saleStatus}
                onChange={(e) => setSaleStatus(e.target.value as 'Confirmed' | 'Pending')}
                className={INPUT_CLASS}
              >
                <option value="Confirmed">Confirmed</option>
                <option value="Pending">Pending Transfer</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Customer (optional)</span>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className={INPUT_CLASS}
              />
            </label>
          </div>

          <div className="bg-primary-container rounded-lg p-3.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-on-primary-container">Sale Total</span>
            <span className="text-lg font-bold text-primary tabular-nums">
              {formatNaira(qty * unitPrice)}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
            >
              Confirm &amp; Save Sale
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
