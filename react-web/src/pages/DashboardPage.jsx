import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Tags, Boxes, AlertTriangle, ArrowRight } from 'lucide-react';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { fetchInventoryOverview } from '../services/inventoryService';
import { getErrorMessage } from '../services/api';
import { FALLBACK_IMAGE, formatCurrency, formatDate } from '../utils/formatters';

export default function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchInventoryOverview();
        if (active) setOverview(data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Unable to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const recentProducts = useMemo(() => {
    if (!overview?.products) return [];
    return [...overview.products]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);
  }, [overview]);

  if (loading) {
    return <LoadingSpinner label="Loading dashboard..." />;
  }

  if (error) {
    return (
      <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  const summary = overview?.summary || {};
  const lowStock = overview?.lowStockProducts || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Overview of catalog size, stock levels, and items needing restock.
          </p>
        </div>
        <Link
          to="/products/new"
          className="inline-flex items-center justify-center px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
        >
          Add product
        </Link>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={summary.totalProducts ?? 0}
          subtitle={`${summary.activeCount ?? 0} active`}
          icon={Package}
          tone="blue"
        />
        <StatCard
          title="Total Categories"
          value={summary.totalCategories ?? 0}
          subtitle="Product groupings"
          icon={Tags}
          tone="neutral"
        />
        <StatCard
          title="Total Inventory Items"
          value={summary.totalItems ?? 0}
          subtitle="Units across all SKUs"
          icon={Boxes}
          tone="emerald"
        />
        <StatCard
          title="Low Stock Products"
          value={summary.lowStockCount ?? 0}
          subtitle="10 units or fewer"
          icon={AlertTriangle}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Products */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Products</h2>
            <Link
              to="/products"
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No products yet"
                description="Add your first product to see it listed here."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {recentProducts.map((product) => (
                <Link
                  key={product.id}
                  to={`/products/${product.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={product.image || FALLBACK_IMAGE}
                      alt={product.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                      className="w-10 h-10 rounded-md object-cover border border-slate-200 bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {product.sku} · {product.categoryName} · Added {formatDate(product.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium text-slate-900 tabular-nums">
                      {formatCurrency(product.price)}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {product.quantity} in stock
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Inventory Summary */}
        <div className="bg-white border border-slate-200 rounded-lg flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Inventory Summary</h2>
          </div>

          <div className="p-5 space-y-4">
            <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200">
              <p className="text-xs text-slate-500">Estimated Stock Value</p>
              <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                {formatCurrency(summary.totalValue ?? 0)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-md border border-slate-200">
                <p className="text-xs text-slate-500">Active SKUs</p>
                <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                  {summary.activeCount ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-md border border-slate-200">
                <p className="text-xs text-slate-500">Inactive SKUs</p>
                <p className="mt-1 font-semibold text-slate-900 tabular-nums">
                  {summary.inactiveCount ?? 0}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Low Stock Watchlist
                </h3>
                <Link
                  to="/inventory"
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Adjust
                </Link>
              </div>

              {lowStock.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  All products are above the 10-unit threshold.
                </p>
              ) : (
                <ul className="space-y-2">
                  {lowStock.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-sm py-1.5 border-b border-slate-100 last:border-0"
                    >
                      <Link
                        to={`/products/${item.id}`}
                        className="text-slate-700 hover:text-blue-600 truncate"
                      >
                        {item.name}
                      </Link>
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
        </div>
      </div>
    </div>
  );
}
