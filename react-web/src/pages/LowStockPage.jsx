import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, PackagePlus, X } from 'lucide-react';
import {
  adjustInventoryStock,
  fetchInventoryOverview,
} from '../services/inventoryService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { FALLBACK_IMAGE, formatCurrency } from '../utils/formatters';

export default function LowStockPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [restockItem, setRestockItem] = useState(null);
  const [restockQty, setRestockQty] = useState('10');
  const [restockReason, setRestockReason] = useState('Low-stock replenishment');
  const [submitting, setSubmitting] = useState(false);

  const loadLowStock = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchInventoryOverview();
      const sorted = [...(data.lowStockProducts || [])].sort(
        (a, b) => a.quantity - b.quantity
      );
      setProducts(sorted);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load low-stock items.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLowStock();
  }, [loadLowStock]);

  const outOfStockCount = useMemo(
    () => products.filter((p) => p.quantity === 0).length,
    [products]
  );

  async function handleRestock(e) {
    e.preventDefault();
    if (!restockItem) return;
    const amount = Number(restockQty);
    if (Number.isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
      showToast('Enter a positive whole number.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await adjustInventoryStock({
        productId: restockItem.id,
        type: 'ADD',
        quantity: amount,
        reason: restockReason,
      });
      showToast(`Added ${amount} units to ${restockItem.name}.`);
      setRestockItem(null);
      await loadLowStock();
    } catch (err) {
      showToast(getErrorMessage(err, 'Restock failed.'), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Checking stock levels..." />;
  }

  if (error) {
    return (
      <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Low Stock</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Products at 10 units or fewer that need replenishment.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
            Out of stock: {outOfStockCount}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
            Total alerts: {products.length}
          </span>
        </div>
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No low-stock alerts"
          description="All products currently have more than 10 units available."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="divide-y divide-slate-200">
            {products.map((item) => (
              <div
                key={item.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={item.image || FALLBACK_IMAGE}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                    className="w-12 h-12 rounded-lg object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/products/${item.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-blue-600 block truncate"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span className="font-mono">{item.sku}</span> · {item.categoryName} ·{' '}
                      <span className="tabular-nums font-medium text-slate-700">
                        {formatCurrency(item.price)}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <StatusBadge
                    status={item.quantity === 0 ? 'OUT' : 'LOW'}
                    label={item.quantity === 0 ? 'Out of stock' : `${item.quantity} left`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setRestockItem(item);
                      setRestockQty('15');
                      setRestockReason('Low-stock replenishment');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    Restock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {restockItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-lg shadow-lg max-w-md w-full p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Restock Product
              </h2>
              <button
                type="button"
                onClick={() => setRestockItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRestock} className="mt-4 space-y-4">
              <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-sm">
                <p className="font-semibold text-slate-900">{restockItem.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  SKU: {restockItem.sku} · Current stock: {restockItem.quantity} units
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Quantity to add
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Reference / Note
                </label>
                <input
                  type="text"
                  value={restockReason}
                  onChange={(e) => setRestockReason(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRestockItem(null)}
                  className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Add Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
