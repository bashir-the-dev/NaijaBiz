import React, { useState } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import { Modal } from '../components/Modal';
import { INPUT_CLASS, PageHeader, SELECT_CLASS, StatusLabel } from '../components/ui';
import { useStore } from '../context/StoreContext';
import type { OrderStatus } from '../types';
import { formatNaira } from '../utils/format';

export function CustomersPage() {
  const {
    data,
    addCustomer,
    addOrder,
    updateOrderStatus,
    recordCustomerPayment,
    navigate,
  } = useStore();
  const [selectedOrderId, setSelectedOrderId] = useState(data.orders[0]?.id ?? '');

  const [addCustOpen, setAddCustOpen] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custLocation, setCustLocation] = useState('');

  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [orderCustomerId, setOrderCustomerId] = useState(data.customers[0]?.id ?? '');
  const [orderProductId, setOrderProductId] = useState(data.products[0]?.id ?? '');
  const [orderQty, setOrderQty] = useState(2);
  const [orderPaid, setOrderPaid] = useState('');

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentError, setPaymentError] = useState('');

  const selectedOrder = data.orders.find((o) => o.id === selectedOrderId) ?? data.orders[0];

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) return;
    const created = addCustomer({
      name: custName.trim(),
      phone: custPhone.trim() || '+234 800 000 0000',
      location: custLocation.trim() || 'Yaba, Lagos',
      balanceDue: 0,
    });
    setOrderCustomerId(created.id);
    setAddCustOpen(false);
    setCustName('');
    setCustPhone('');
    setCustLocation('');
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const product = data.products.find((p) => p.id === orderProductId) ?? data.products[0];
    if (!product || orderQty <= 0) return;
    const created = addOrder({
      customerId: orderCustomerId || data.customers[0]?.id || '',
      items: [
        {
          productName: product.name.split('(')[0].trim(),
          quantity: orderQty,
          unit: product.unit,
          unitPrice: product.sellingPrice,
        },
      ],
      amountPaid: Math.max(0, Number(orderPaid) || 0),
    });
    setSelectedOrderId(created.id);
    setNewOrderOpen(false);
    setOrderQty(2);
    setOrderPaid('');
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    const numeric = Number(paymentAmount);
    if (!numeric || numeric <= 0) {
      setPaymentError('Enter an amount greater than ₦0.');
      return;
    }
    setPaymentError('');
    recordCustomerPayment(selectedOrder.id, numeric);
    setPaymentOpen(false);
    setPaymentAmount('');
  };

  const statusTone = (status: OrderStatus) => {
    if (status === 'Completed') return 'success';
    if (status === 'Processing') return 'info';
    if (status === 'Pending') return 'warning';
    return 'error';
  };

  const selectedOrderProd = data.products.find((p) => p.id === orderProductId) ?? data.products[0];
  const newOrderTotal = (selectedOrderProd?.sellingPrice ?? 0) * orderQty;

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Customers & Orders"
        subtitle="Manage regular buyers, credit balances, and delivery order progress."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setOrderCustomerId(selectedOrder?.customerId || data.customers[0]?.id || '');
                setNewOrderOpen(true);
              }}
              className="inline-flex items-center gap-2 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>New Order</span>
            </button>
            <button
              type="button"
              onClick={() => setAddCustOpen(true)}
              className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-secondary px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Customer</span>
            </button>
          </>
        }
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Directory & Orders */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="bg-surface border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-4 border-b border-outline-variant flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-on-surface">Customer Directory</h3>
              <span className="text-xs text-on-surface-variant tabular-nums">
                {38 + data.customers.length} active customers
              </span>
            </div>
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Customer
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">Phone</th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Orders
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right">
                    Balance Due
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {data.customers.map((c) => {
                  const active = selectedOrder?.customerId === c.id;
                  const selectCustomer = () => {
                    const match = data.orders.find((o) => o.customerId === c.id);
                    if (match) {
                      setSelectedOrderId(match.id);
                    } else {
                      setOrderCustomerId(c.id);
                      setNewOrderOpen(true);
                    }
                  };
                  return (
                    <tr
                      key={c.id}
                      tabIndex={0}
                      onClick={selectCustomer}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectCustomer();
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <td className="px-4 py-3 text-sm font-medium text-on-surface whitespace-nowrap">
                        {c.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
                        {c.phone}
                      </td>
                      <td className="px-4 py-3 text-xs text-on-surface text-right tabular-nums">
                        {c.ordersCount}
                      </td>
                      <td
                        className={`px-4 py-3 text-sm font-semibold text-right tabular-nums whitespace-nowrap ${
                          c.balanceDue > 0 ? 'text-on-warning-container' : 'text-on-success-container'
                        }`}
                      >
                        {formatNaira(c.balanceDue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-surface border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
            <div className="px-5 py-4 border-b border-outline-variant">
              <h3 className="text-[15px] font-semibold text-on-surface">Customer Orders</h3>
            </div>
            <table className="w-full text-left border-collapse">
              <thead className="bg-surface-container-low border-b border-outline-variant">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant">
                    Order ID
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
                {data.orders.map((ord) => {
                  const active = selectedOrder?.id === ord.id;
                  return (
                    <tr
                      key={ord.id}
                      tabIndex={0}
                      onClick={() => setSelectedOrderId(ord.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedOrderId(ord.id);
                        }
                      }}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-primary-container' : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                        {ord.id}
                      </td>
                      <td className="px-4 py-3 text-sm text-on-surface whitespace-nowrap">
                        {ord.customerName}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-on-surface text-right tabular-nums whitespace-nowrap">
                        {formatNaira(ord.total)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusLabel tone={statusTone(ord.status)} label={ord.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Order Details & Activity Timeline */}
        {selectedOrder && (
          <aside className="lg:col-span-5 bg-surface border border-outline-variant rounded-xl p-5 lg:p-6 shadow-sm flex flex-col gap-5 sticky top-20">
            <div className="flex items-start justify-between gap-3 border-b border-outline-variant pb-4">
              <div>
                <span className="font-mono text-xs text-on-surface-variant">
                  {selectedOrder.id}
                </span>
                <h3 className="text-base font-bold text-on-surface mt-0.5">
                  {selectedOrder.customerName}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {selectedOrder.customerPhone} · {selectedOrder.customerLocation}
                </p>
              </div>
              <select
                aria-label="Update order status"
                value={selectedOrder.status}
                onChange={(e) => updateOrderStatus(selectedOrder.id, e.target.value as OrderStatus)}
                className={`${SELECT_CLASS} px-2.5 py-1.5 text-xs font-semibold`}
              >
                <option value="Pending">Pending</option>
                <option value="Processing">Processing</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-lg p-4 flex flex-col gap-2">
              {selectedOrder.items.map((item, idx) => (
                <div key={`${item.productName}-${idx}`} className="flex justify-between text-xs">
                  <span className="text-on-surface">
                    {item.productName} ({item.quantity} {item.unit})
                  </span>
                  <span className="tabular-nums font-medium text-on-surface">
                    {formatNaira(item.quantity * item.unitPrice)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-bold pt-2 mt-1 border-t border-outline-variant">
                <span>Order Total</span>
                <span className="tabular-nums text-primary">{formatNaira(selectedOrder.total)}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-on-surface-variant">Outstanding Balance</span>
                <span
                  className={`tabular-nums ${
                    selectedOrder.balanceDue > 0
                      ? 'text-on-warning-container'
                      : 'text-on-success-container'
                  }`}
                >
                  {formatNaira(selectedOrder.balanceDue)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedOrder.balanceDue > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPaymentError('');
                    setPaymentAmount(String(selectedOrder.balanceDue));
                    setPaymentOpen(true);
                  }}
                  className="flex-1 bg-primary text-on-primary hover:bg-secondary px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Record Payment
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('invoices')}
                className="flex-1 bg-surface border border-outline-variant hover:bg-surface-container text-on-surface px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors"
              >
                View Invoices
              </button>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-on-surface mb-3">Activity Timeline</h4>
              <ol className="flex flex-col gap-3.5 border-l border-outline-variant pl-4 ml-1">
                {selectedOrder.timeline.map((step) => (
                  <li key={step.id}>
                    <p className="text-xs font-semibold text-on-surface">{step.label}</p>
                    <p className="text-xs text-on-surface-variant mt-0.5">{step.meta}</p>
                  </li>
                ))}
              </ol>
            </div>
          </aside>
        )}
      </section>

      {/* Add Customer Modal */}
      <Modal
        open={addCustOpen}
        onClose={() => setAddCustOpen(false)}
        title="Add New Customer"
        subtitle="Track wholesale buyers and credit balances."
      >
        <form onSubmit={handleAddCustomer} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Customer Name</span>
            <input
              type="text"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="e.g. Alhaji Musa Stores"
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Phone Number</span>
            <input
              type="tel"
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="+234 803 000 0000"
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Location</span>
            <input
              type="text"
              value={custLocation}
              onChange={(e) => setCustLocation(e.target.value)}
              placeholder="e.g. Sabo, Yaba"
              className={INPUT_CLASS}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddCustOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
            >
              Add Customer
            </button>
          </div>
        </form>
      </Modal>

      {/* New Order Modal */}
      <Modal
        open={newOrderOpen}
        onClose={() => setNewOrderOpen(false)}
        title="Create Customer Order"
        subtitle="Track delivery progress and any part-payment balance."
      >
        <form onSubmit={handleCreateOrder} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Customer</span>
            <select
              value={orderCustomerId}
              onChange={(e) => setOrderCustomerId(e.target.value)}
              className={INPUT_CLASS}
            >
              {data.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.location})
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-xs font-semibold text-on-surface">Product</span>
              <select
                value={orderProductId}
                onChange={(e) => setOrderProductId(e.target.value)}
                className={INPUT_CLASS}
              >
                {data.products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatNaira(p.sellingPrice)})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Quantity</span>
              <input
                type="number"
                min={1}
                value={orderQty}
                onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value) || 1))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">
              Deposit / Amount Paid Now (₦)
            </span>
            <input
              type="number"
              min={0}
              max={newOrderTotal}
              value={orderPaid}
              onChange={(e) => setOrderPaid(e.target.value)}
              placeholder={`0 to ${newOrderTotal}`}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </label>
          <div className="bg-primary-container rounded-lg p-3.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-on-primary-container">Order Total</span>
            <span className="text-base font-bold text-primary tabular-nums">
              {formatNaira(newOrderTotal)}
            </span>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewOrderOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
            >
              Create Order
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        title="Record Order Payment"
        subtitle={`${selectedOrder?.id} · Balance due ${formatNaira(selectedOrder?.balanceDue ?? 0)}`}
      >
        <form onSubmit={handleRecordPayment} className="flex flex-col gap-4">
          {paymentError && (
            <div className="rounded-lg bg-error-container text-on-error-container px-3 py-2 text-xs font-medium">
              {paymentError}
            </div>
          )}
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Amount Received (₦)</span>
            <input
              type="number"
              min={1}
              max={selectedOrder?.balanceDue ?? undefined}
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className={`${INPUT_CLASS} tabular-nums`}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPaymentOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
            >
              Confirm Payment
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
