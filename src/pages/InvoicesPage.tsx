import React, { useId, useState } from 'react';
import { Copy, Plus, Printer, Trash2 } from 'lucide-react';
import { COMPACT_INPUT_CLASS, INPUT_CLASS, PageHeader, SELECT_CLASS, StatusLabel } from '../components/ui';
import { useStore } from '../context/StoreContext';
import type { InvoiceLineItem, InvoiceStatus } from '../types';
import { formatNaira } from '../utils/format';

export function InvoicesPage() {
  const {
    data,
    selectedInvoiceId,
    setSelectedInvoiceId,
    addInvoice,
    updateInvoiceStatus,
    showToast,
  } = useStore();

  const datalistId = useId();
  const [customerName, setCustomerName] = useState('Mama Titi Stores');
  const [status, setStatus] = useState<InvoiceStatus>('Paid');
  const [discount, setDiscount] = useState('4000');
  const [items, setItems] = useState<InvoiceLineItem[]>([
    {
      id: 'draft-1',
      productName: 'Indomie Chicken',
      quantity: 5,
      unit: 'cartons',
      unitPrice: 12000,
    },
    {
      id: 'draft-2',
      productName: 'Milo Refill 400g',
      quantity: 8,
      unit: 'packs',
      unitPrice: 3500,
    },
  ]);

  const activeInvoice =
    data.invoices.find((inv) => inv.id === selectedInvoiceId) ?? data.invoices[0];

  const formSubtotal = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
  const formDiscount = Math.min(formSubtotal, Math.max(0, Number(discount) || 0));
  const formTotal = Math.max(0, formSubtotal - formDiscount);

  const previewSubtotal = activeInvoice
    ? activeInvoice.items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0)
    : 0;
  const previewDiscount = activeInvoice?.discount ?? 0;
  const previewTotal = Math.max(0, previewSubtotal - previewDiscount);

  const handleAddLine = () => {
    const prod = data.products[0];
    setItems((prev) => [
      ...prev,
      {
        id: `draft-${Date.now()}`,
        productName: prod?.name.split('(')[0].trim() || 'Item',
        quantity: 1,
        unit: prod?.unit || 'units',
        unitPrice: prod?.sellingPrice || 1000,
      },
    ]);
  };

  const handleUpdateLine = (id: string, patch: Partial<InvoiceLineItem>) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return it;
        const next = { ...it, ...patch };
        if (patch.productName !== undefined) {
          const match = data.products.find(
            (p) =>
              p.name.toLowerCase() === patch.productName!.toLowerCase() ||
              p.name.split('(')[0].trim().toLowerCase() === patch.productName!.toLowerCase()
          );
          if (match) {
            next.unitPrice = match.sellingPrice;
            next.unit = match.unit;
          }
        }
        return next;
      })
    );
  };

  const handleRemoveLine = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || items.length === 0) return;
    addInvoice({
      customerName: customerName.trim(),
      status,
      discount: formDiscount,
      items: items.map((it) => ({ ...it })),
    });
  };

  const handleCopySummary = async () => {
    if (!activeInvoice) return;
    const lines = [
      data.profile.businessName.toUpperCase(),
      `Receipt: #${activeInvoice.id} (${activeInvoice.dateLabel})`,
      `Customer: ${activeInvoice.customerName}`,
      '---',
      ...activeInvoice.items.map(
        (it) =>
          `${it.quantity}x ${it.productName} - ${formatNaira(it.quantity * it.unitPrice)}`
      ),
      '---',
      `Subtotal: ${formatNaira(previewSubtotal)}`,
      previewDiscount > 0 ? `Discount: -${formatNaira(previewDiscount)}` : '',
      `TOTAL (${activeInvoice.status.toUpperCase()}): ${formatNaira(previewTotal)}`,
      'Thank you for your patronage!',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      showToast('Receipt summary copied for sharing');
    } catch {
      showToast('Could not copy automatically', 'warning');
    }
  };

  const statusTone = (st: InvoiceStatus) => {
    if (st === 'Paid') return 'success';
    if (st === 'Part Paid') return 'warning';
    return 'error';
  };

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Invoices & Receipts"
        subtitle="Create itemised Naira invoices and preview printable customer receipts."
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Invoice List + Creation Form */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-surface border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-4 border-b border-outline-variant">
              <h3 className="text-[15px] font-semibold text-on-surface">Recent Invoices</h3>
            </div>
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Invoice
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Customer
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Total
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {data.invoices.map((inv) => {
                  const invTotal =
                    inv.items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0) -
                    inv.discount;
                  const active = activeInvoice?.id === inv.id;
                  return (
                    <tr
                      key={inv.id}
                      tabIndex={0}
                      onClick={() => setSelectedInvoiceId(inv.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedInvoiceId(inv.id);
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                        {inv.id}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-on-surface whitespace-nowrap">
                        {inv.customerName}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-on-surface text-right tabular-nums whitespace-nowrap">
                        {formatNaira(Math.max(0, invTotal))}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusLabel tone={statusTone(inv.status)} label={inv.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Create Invoice Form */}
          <form
            onSubmit={handleSaveInvoice}
            className="bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-4"
          >
            <h3 className="text-[15px] font-semibold text-on-surface">Create New Invoice</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Customer Name</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Payment Status</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                  className={INPUT_CLASS}
                >
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Part Paid">Part Paid</option>
                </select>
              </label>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-on-surface">Itemised Products</p>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Row
                </button>
              </div>

              <div className="grid grid-cols-12 gap-2 text-[11px] font-medium text-on-surface-variant px-0.5">
                <span className="col-span-5">Product</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-3 text-right">Unit Price (₦)</span>
                <span className="col-span-2 text-right">Remove</span>
              </div>

              <datalist id={datalistId}>
                {data.products.map((p) => (
                  <option key={p.id} value={p.name.split('(')[0].trim()} />
                ))}
              </datalist>

              {items.map((line) => (
                <div key={line.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    list={datalistId}
                    aria-label="Product name"
                    value={line.productName}
                    onChange={(e) => handleUpdateLine(line.id, { productName: e.target.value })}
                    className={`col-span-5 ${COMPACT_INPUT_CLASS}`}
                  />
                  <input
                    type="number"
                    min={1}
                    aria-label="Quantity"
                    value={line.quantity}
                    onChange={(e) =>
                      handleUpdateLine(line.id, {
                        quantity: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className={`col-span-2 ${COMPACT_INPUT_CLASS} px-2 text-right tabular-nums`}
                  />
                  <input
                    type="number"
                    min={0}
                    aria-label="Unit price"
                    value={line.unitPrice}
                    onChange={(e) =>
                      handleUpdateLine(line.id, {
                        unitPrice: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className={`col-span-3 ${COMPACT_INPUT_CLASS} px-2 text-right tabular-nums`}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveLine(line.id)}
                    aria-label="Remove item row"
                    disabled={items.length <= 1}
                    className="col-span-2 inline-flex justify-end text-on-surface-variant hover:text-on-error-container disabled:opacity-40 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              <div className="border-t border-outline-variant pt-3 mt-1 flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span className="tabular-nums font-medium">{formatNaira(formSubtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-on-success-container">Discount (₦)</span>
                  <input
                    type="number"
                    min={0}
                    max={formSubtotal}
                    aria-label="Discount in Naira"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-28 rounded-lg border border-outline-variant bg-surface px-2 py-1 text-xs text-right tabular-nums focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div className="flex justify-between text-sm font-bold text-on-surface pt-1">
                  <span>Total</span>
                  <span className="tabular-nums">{formatNaira(formTotal)}</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="bg-primary text-on-primary hover:bg-secondary px-5 py-2.5 rounded-lg text-sm font-semibold self-start transition-colors"
            >
              Save Invoice
            </button>
          </form>
        </div>

        {/* Right: Printable Nigerian Naira Receipt Preview */}
        {activeInvoice && (
          <aside className="lg:col-span-5 bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-4 sticky top-20">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-on-surface">
                Printable Receipt Preview
              </h3>
              <select
                aria-label="Invoice status"
                value={activeInvoice.status}
                onChange={(e) =>
                  updateInvoiceStatus(activeInvoice.id, e.target.value as InvoiceStatus)
                }
                className={`${SELECT_CLASS} px-2.5 py-1 text-xs font-semibold`}
              >
                <option value="Paid">Paid</option>
                <option value="Part Paid">Part Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>

            <div
              id="printable-receipt"
              className="bg-background border border-dashed border-outline rounded-xl p-5 flex flex-col gap-4 font-mono text-xs"
            >
              <div className="text-center border-b border-dashed border-outline pb-3.5">
                <p className="text-sm font-bold text-on-surface uppercase tracking-wider">
                  {data.profile.businessName}
                </p>
                <p className="text-on-surface-variant mt-1">{data.profile.address}</p>
                <p className="text-on-surface-variant">{data.profile.phone}</p>
              </div>

              <div className="flex justify-between text-on-surface-variant">
                <span>RCPT: #{activeInvoice.id}</span>
                <span>{activeInvoice.dateLabel}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-on-surface">
                <span className="truncate">Customer: {activeInvoice.customerName}</span>
                <span className="font-bold uppercase text-primary shrink-0">
                  {activeInvoice.status}
                </span>
              </div>

              <div className="border-y border-dashed border-outline py-3 flex flex-col gap-2">
                {activeInvoice.items.map((it) => (
                  <div key={it.id} className="flex justify-between gap-2">
                    <span>
                      {it.quantity}x {it.productName}
                    </span>
                    <span className="tabular-nums shrink-0 font-medium">
                      {formatNaira(it.quantity * it.unitPrice)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatNaira(previewSubtotal)}</span>
                </div>
                {previewDiscount > 0 && (
                  <div className="flex justify-between text-on-surface-variant">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatNaira(previewDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-on-surface pt-2 mt-1 border-t border-outline-variant">
                  <span>
                    {activeInvoice.status === 'Paid'
                      ? 'TOTAL PAID'
                      : `TOTAL (${activeInvoice.status.toUpperCase()})`}
                  </span>
                  <span className="tabular-nums text-primary">{formatNaira(previewTotal)}</span>
                </div>
              </div>

              <p className="text-center text-on-surface-variant pt-3 border-t border-dashed border-outline">
                Thank you for your patronage! · Powered by NaijaBiz AI
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 bg-primary text-on-primary hover:bg-secondary px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="inline-flex items-center justify-center gap-1.5 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Summary
              </button>
            </div>
          </aside>
        )}
      </section>
    </main>
  );
}
