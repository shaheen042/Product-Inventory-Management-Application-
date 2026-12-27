import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, AlertTriangle } from 'lucide-react';
import {
  adjustInventoryStock,
  fetchInventoryOverview,
} from '../services/inventoryService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import FormField from '../components/FormField';
import { formatDateTime } from '../utils/formatters';

export default function InventoryPage() {
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState('');
  const [adjustType, setAdjustType] = useState('ADD');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInventoryOverview();
      setOverview(data);
      if (data.products?.length > 0) {
        setSelectedId((prev) => prev || data.products[0].id);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load inventory.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedProduct = useMemo(() => {
    return overview?.products?.find((p) => p.id === selectedId) || null;
  }, [overview, selectedId]);

  async function handleAdjust(e) {
    e.preventDefault();
    setFormError('');

    const amount = Number(quantity);
    if (!selectedProduct) {
      setFormError('Select a product first.');
      return;
    }
    if (Number.isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
      setFormError('Enter a positive whole number.');
      return;
    }
    if (adjustType === 'REDUCE' && selectedProduct.quantity - amount < 0) {
      const msg = `Cannot reduce by ${amount}. Only ${selectedProduct.quantity} units available.`;
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);
    try {
      await adjustInventoryStock({
        productId: selectedProduct.id,
        type: adjustType,
        quantity: amount,
        reason,
      });
      showToast(
        adjustType === 'ADD'
          ? `Added ${amount} units to ${selectedProduct.sku}.`
          : `Reduced ${amount} units from ${selectedProduct.sku}.`
      );
      setQuantity('1');
      setReason('');
      await loadData();
    } catch (err) {
      const msg = getErrorMessage(err, 'Stock adjustment failed.');
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading inventory..." />;
  }

  if (error) {
    return (
      <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const products = overview?.products || [];
  const lowStock = overview?.lowStockProducts || [];
  const movements = overview?.movements || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-black tracking-tight">Inventory</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Record stock receipts, deductions, and monitor low-stock SKUs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stock Adjustment Form */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Adjust Stock</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a product to add incoming stock or record outbound reductions.
          </p>

          {formError && (
            <div className="mt-4 px-3 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
              {formError}
            </div>
          )}

          <form onSubmit={handleAdjust} className="mt-5 space-y-4">
            <FormField label="Product" required htmlFor="inv-product">
              <select
                id="inv-product"
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setFormError('');
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
            </FormField>

            {selectedProduct && (
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-md text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">SKU Code</span>
                  <span className="font-mono font-medium text-slate-900">
                    {selectedProduct.sku}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Available Stock</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {selectedProduct.quantity} units
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Adjustment type">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType('ADD')}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 text-sm font-medium rounded-md border transition-colors ${
                      adjustType === 'ADD'
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-700'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowDownLeft className="w-4 h-4" />
                    Add stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('REDUCE')}
                    className={`flex items-center justify-center gap-1.5 py-2 px-3 text-sm font-medium rounded-md border transition-colors ${
                      adjustType === 'REDUCE'
                        ? 'bg-rose-50 border-rose-600 text-rose-700'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    Reduce stock
                  </button>
                </div>
              </FormField>

              <FormField label="Quantity" required htmlFor="inv-qty">
                <input
                  id="inv-qty"
                  type="number"
                  min="1"
                  step="1"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setFormError('');
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>
            </div>

            <FormField label="Reason / Reference" htmlFor="inv-reason">
              <input
                id="inv-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Restock PO #415, Damaged unit write-off"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </FormField>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting || products.length === 0}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
              >
                {submitting ? 'Updating...' : 'Apply stock adjustment'}
              </button>
            </div>
          </form>
        </div>

        {/* Low Stock Panel */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Low Stock Products ({lowStock.length})
            </h2>
          </div>

          {lowStock.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              All products are sufficiently stocked.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {lowStock.map((item) => (
                <li
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">{item.name}</p>
                    <p className="text-xs font-mono text-slate-500">{item.sku}</p>
                  </div>
                  <StatusBadge
                    status={item.quantity === 0 ? 'OUT' : 'LOW'}
                    label={`${item.quantity} left`}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Stock Movement History */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">Stock Movement History</h2>
        </div>

        {movements.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No movements recorded"
              description="Stock additions and reductions will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Product
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Type
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">
                    Qty
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">
                    Stock Change
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Reason
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 text-right">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {movements.map((mov) => (
                  <tr key={mov.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{mov.productName}</p>
                      <p className="text-xs font-mono text-slate-500">{mov.sku}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={mov.type} />
                    </td>
                    <td className="px-4 py-3 text-right font-medium tabular-nums">
                      {mov.type === 'ADD' ? `+${mov.quantity}` : `-${mov.quantity}`}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">
                      {mov.previousStock} → {mov.newStock}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{mov.reason}</td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">
                      {formatDateTime(mov.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
