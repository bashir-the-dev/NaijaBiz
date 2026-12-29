import React, { useMemo, useState } from 'react';
import { AlertTriangle, Package, PackagePlus, Plus, Search, X } from 'lucide-react';
import { Modal } from '../components/Modal';
import { INPUT_CLASS, KpiCard, PageHeader, SELECT_CLASS, StatusLabel } from '../components/ui';
import { type InventoryStatusFilter, useStore } from '../context/StoreContext';
import type { Product } from '../types';
import { formatNaira, generateId } from '../utils/format';

const CATEGORY_OPTIONS = [
  'Noodles & Grains',
  'Dairy & Beverages',
  'Cereals',
  'Drinks',
  'Cooking & Oils',
  'Pantry',
];

export function InventoryPage() {
  const {
    data,
    totalStockValue,
    lowStockProducts,
    outOfStockProducts,
    inventoryStatusFilter,
    setInventoryStatusFilter,
    inventoryQuery,
    setInventoryQuery,
    addProduct,
    updateProduct,
    restockProduct,
  } = useStore();

  const [categoryFilter, setCategoryFilter] = useState('All Categories');

  const [addOpen, setAddOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState(20);

  // Add Product form state
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCategory, setNewCategory] = useState('Noodles & Grains');
  const [newUnit, setNewUnit] = useState('cartons');
  const [newCost, setNewCost] = useState('');
  const [newSell, setNewSell] = useState('');
  const [newQty, setNewQty] = useState('12');

  const categories = useMemo(() => {
    const set = new Set(data.products.map((p) => p.category));
    return ['All Categories', ...Array.from(set)];
  }, [data.products]);

  const getStatus = (p: Product): Exclude<InventoryStatusFilter, 'All'> => {
    if (p.quantity <= 0) return 'Out of Stock';
    if (p.quantity < data.profile.lowStockThreshold) return 'Low Stock';
    return 'In Stock';
  };

  const statusCounts = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let out = 0;
    data.products.forEach((p) => {
      if (p.quantity <= 0) out += 1;
      else if (p.quantity < data.profile.lowStockThreshold) low += 1;
      else inStock += 1;
    });
    return {
      All: data.products.length,
      'In Stock': inStock,
      'Low Stock': low,
      'Out of Stock': out,
    };
  }, [data.products, data.profile.lowStockThreshold]);

  const filtered = useMemo(() => {
    const q = inventoryQuery.trim().toLowerCase();
    return data.products.filter((p) => {
      if (categoryFilter !== 'All Categories' && p.category !== categoryFilter) return false;
      const st = getStatus(p);
      if (inventoryStatusFilter !== 'All' && st !== inventoryStatusFilter) return false;
      if (q && !`${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.products, inventoryQuery, categoryFilter, inventoryStatusFilter, data.profile.lowStockThreshold]);

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || Number(newSell) <= 0) return;
    addProduct({
      name: newName.trim(),
      sku: newSku.trim() || generateId('SKU', 3),
      category: newCategory,
      unit: newUnit.trim() || 'units',
      costPrice: Math.max(0, Number(newCost) || Math.round(Number(newSell) * 0.85)),
      sellingPrice: Number(newSell),
      quantity: Math.max(0, Number(newQty) || 0),
    });
    setAddOpen(false);
    setNewName('');
    setNewSku('');
    setNewCost('');
    setNewSell('');
    setNewQty('12');
  };

  const handleUpdateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProd || !editingProd.name.trim()) return;
    updateProduct(editingProd.id, {
      name: editingProd.name.trim(),
      costPrice: Math.max(0, editingProd.costPrice),
      sellingPrice: Math.max(1, editingProd.sellingPrice),
      quantity: Math.max(0, editingProd.quantity),
      category: editingProd.category,
      unit: editingProd.unit.trim() || 'units',
    });
    setEditingProd(null);
  };

  const handleConfirmRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restockTarget || restockQty <= 0) return;
    restockProduct(restockTarget.id, restockQty);
    setRestockTarget(null);
    setRestockQty(20);
  };

  const clearFilters = () => {
    setInventoryQuery('');
    setCategoryFilter('All Categories');
    setInventoryStatusFilter('All');
  };

  return (
    <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto flex flex-col gap-6">
      <PageHeader
        title="Products & Inventory"
        subtitle="Monitor stock levels, unit margins, and low-stock warnings across your store."
        actions={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 bg-primary text-on-primary hover:bg-secondary px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        }
      />

      {/* Inventory KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <KpiCard
          label="Total Products"
          value={118 + data.products.length}
          icon={<Package className="w-4 h-4 text-on-surface-variant shrink-0" />}
          onClick={() => setInventoryStatusFilter('All')}
          meta={
            <span className="text-on-surface-variant">
              {data.products.length} tracked SKUs shown below
            </span>
          }
        />
        <KpiCard
          label="Total Stock Value"
          value={formatNaira(totalStockValue)}
          meta={<span className="font-semibold text-on-success-container">At cost price</span>}
        />
        <KpiCard
          label="Low-Stock Count"
          value={lowStockProducts.length}
          tone="warning"
          icon={<AlertTriangle className="w-4 h-4 text-on-warning-container shrink-0" />}
          onClick={() => setInventoryStatusFilter('Low Stock')}
          meta={
            <span className="text-on-warning-container">
              Below {data.profile.lowStockThreshold}-unit threshold
            </span>
          }
        />
        <KpiCard
          label="Out-of-Stock Count"
          value={outOfStockProducts.length}
          tone="error"
          icon={<AlertTriangle className="w-4 h-4 text-on-error-container shrink-0" />}
          onClick={() => setInventoryStatusFilter('Out of Stock')}
          meta={<span className="text-on-error-container">Needs immediate restock</span>}
        />
      </section>

      {/* Search & Filters */}
      <section className="bg-surface border border-outline-variant rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant pointer-events-none" />
            <input
              type="search"
              aria-label="Search inventory products"
              value={inventoryQuery}
              onChange={(e) => setInventoryQuery(e.target.value)}
              placeholder="Search Indomie, Peak Milk, SKU..."
              className="w-full rounded-lg border border-outline-variant bg-surface pl-9 pr-8 py-2 text-sm text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            {inventoryQuery && (
              <button
                type="button"
                onClick={() => setInventoryQuery('')}
                aria-label="Clear product search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <select
            aria-label="Category filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={SELECT_CLASS}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-container rounded-lg">
          {(['All', 'In Stock', 'Low Stock', 'Out of Stock'] as InventoryStatusFilter[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setInventoryStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
                inventoryStatusFilter === st
                  ? 'bg-surface text-on-surface shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {st} ({statusCounts[st]})
            </button>
          ))}
        </div>
      </section>

      {/* Product Table */}
      <section className="bg-surface border border-outline-variant rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-surface-container-low border-b border-outline-variant">
            <tr>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Product
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                SKU
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Category
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap text-right">
                Cost Price
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap text-right">
                Selling Price
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap text-right">
                Available Qty
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant whitespace-nowrap">
                Stock Status
              </th>
              <th className="px-4 py-3 text-xs font-semibold text-on-surface-variant text-right whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {filtered.map((p) => {
              const st = getStatus(p);
              const unitMargin = p.sellingPrice - p.costPrice;
              return (
                <tr key={p.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-on-surface whitespace-nowrap">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-on-surface-variant whitespace-nowrap">
                    {p.sku}
                  </td>
                  <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                    {p.category}
                  </td>
                  <td className="px-4 py-3 text-sm text-on-surface text-right tabular-nums whitespace-nowrap">
                    {formatNaira(p.costPrice)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <span className="text-sm font-medium text-on-surface tabular-nums block">
                      {formatNaira(p.sellingPrice)}
                    </span>
                    <span className="text-[11px] text-on-surface-variant tabular-nums">
                      +{formatNaira(unitMargin)}/unit
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    <span className="text-sm font-medium text-on-surface block">
                      {p.quantity} {p.unit}
                    </span>
                    <div className="w-20 ml-auto h-1.5 rounded-full bg-surface-container mt-1 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          st === 'In Stock'
                            ? 'bg-primary'
                            : st === 'Low Stock'
                              ? 'bg-warning'
                              : 'bg-error'
                        }`}
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(p.quantity > 0 ? 10 : 0, Math.round((p.quantity / Math.max(1, data.profile.lowStockThreshold * 3)) * 100))
                          )}%`,
                        }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusLabel
                      tone={
                        st === 'In Stock' ? 'success' : st === 'Low Stock' ? 'warning' : 'error'
                      }
                      label={st}
                    />
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRestockTarget(p);
                          setRestockQty(20);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Restock</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProd(p)}
                        className="text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:underline"
                      >
                        Edit
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-sm text-on-surface-variant">
                  <p>No products match this search or filter.</p>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-2 text-xs font-semibold text-primary hover:underline"
                  >
                    Clear filters
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* Add Product Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Product"
        subtitle="Track stock counts, wholesale cost, and Naira selling price."
      >
        <form onSubmit={handleAddProduct} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Product Name</span>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Dano Milk Refill (350g)"
              className={INPUT_CLASS}
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">SKU</span>
              <input
                type="text"
                value={newSku}
                onChange={(e) => setNewSku(e.target.value)}
                placeholder="Auto-generated"
                className={`${INPUT_CLASS} font-mono`}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Category</span>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Cost (₦)</span>
              <input
                type="number"
                min={0}
                value={newCost}
                onChange={(e) => setNewCost(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Sell Price (₦)</span>
              <input
                type="number"
                required
                min={1}
                value={newSell}
                onChange={(e) => setNewSell(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Opening Qty</span>
              <input
                type="number"
                min={0}
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-on-surface">Unit</span>
            <input
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="cartons, tins, bags, packs..."
              className={INPUT_CLASS}
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
            >
              Save Product
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Product Modal */}
      <Modal
        open={Boolean(editingProd)}
        onClose={() => setEditingProd(null)}
        title="Edit Product Details"
        subtitle={editingProd?.sku}
      >
        {editingProd && (
          <form onSubmit={handleUpdateProduct} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">Product Name</span>
              <input
                type="text"
                required
                value={editingProd.name}
                onChange={(e) => setEditingProd({ ...editingProd, name: e.target.value })}
                className={INPUT_CLASS}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Category</span>
                <select
                  value={editingProd.category}
                  onChange={(e) => setEditingProd({ ...editingProd, category: e.target.value })}
                  className={INPUT_CLASS}
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Unit</span>
                <input
                  type="text"
                  value={editingProd.unit}
                  onChange={(e) => setEditingProd({ ...editingProd, unit: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Cost (₦)</span>
                <input
                  type="number"
                  min={0}
                  value={editingProd.costPrice}
                  onChange={(e) =>
                    setEditingProd({
                      ...editingProd,
                      costPrice: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Selling (₦)</span>
                <input
                  type="number"
                  min={1}
                  value={editingProd.sellingPrice}
                  onChange={(e) =>
                    setEditingProd({
                      ...editingProd,
                      sellingPrice: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-on-surface">Quantity</span>
                <input
                  type="number"
                  min={0}
                  value={editingProd.quantity}
                  onChange={(e) =>
                    setEditingProd({
                      ...editingProd,
                      quantity: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`${INPUT_CLASS} tabular-nums`}
                />
              </label>
            </div>
            <div className="bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="text-on-surface-variant">Estimated Unit Margin</span>
              <span className="font-semibold text-on-surface tabular-nums">
                {formatNaira(editingProd.sellingPrice - editingProd.costPrice)} per {editingProd.unit || 'unit'}
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingProd(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Restock Modal */}
      <Modal
        open={Boolean(restockTarget)}
        onClose={() => setRestockTarget(null)}
        title={`Restock ${restockTarget?.name ?? ''}`}
        subtitle={`Currently ${restockTarget?.quantity ?? 0} ${restockTarget?.unit ?? 'units'} available`}
      >
        {restockTarget && (
          <form onSubmit={handleConfirmRestock} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[10, 20, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRestockQty(preset)}
                  className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                    restockQty === preset
                      ? 'border-primary bg-primary-container text-on-primary-container'
                      : 'border-outline-variant bg-surface text-on-surface hover:bg-surface-container'
                  }`}
                >
                  +{preset} {restockTarget.unit}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-on-surface">
                Quantity to add ({restockTarget.unit})
              </span>
              <input
                type="number"
                min={1}
                value={restockQty}
                onChange={(e) => setRestockQty(Math.max(1, Number(e.target.value) || 1))}
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </label>
            <p className="text-xs text-on-surface-variant tabular-nums">
              New stock level will be{' '}
              <strong className="text-on-surface">
                {restockTarget.quantity + restockQty} {restockTarget.unit}
              </strong>{' '}
              (est. restock cost: {formatNaira(restockQty * restockTarget.costPrice)}).
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-semibold hover:bg-surface-container"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-primary text-on-primary hover:bg-secondary text-sm font-semibold"
              >
                Confirm Restock
              </button>
            </div>
          </form>
        )}
      </Modal>
    </main>
  );
}
