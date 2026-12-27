import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  AlertTriangle,
  ArrowRight,
  IndianRupee,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import ProductCard from '../components/ProductCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { fetchInventoryOverview } from '../services/inventoryService';
import { getErrorMessage } from '../services/api';
import { formatCurrency } from '../utils/formatters';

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
      .slice(0, 10);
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
  const totalProducts = summary.totalProducts || 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Overview of stock valuation, catalog size, and items needing restock.
          </p>
        </div>
        <Link
          to="/products/new"
          className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
        >
          + Add product
        </Link>
      </div>

      {/* Top KPI cards (Estimated Stock Value first) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Estimated Stock Value"
          value={formatCurrency(summary.totalValue ?? 0)}
          subtitle={`Across ${summary.totalItems ?? 0} total units`}
          icon={IndianRupee}
          tone="primary"
        />
        <StatCard
          title="Total Products"
          value={summary.totalProducts ?? 0}
          subtitle={`${summary.activeCount ?? 0} active · ${summary.totalCategories ?? 0} categories`}
          icon={Package}
          tone="blue"
        />
        <StatCard
          title="Total Inventory Items"
          value={summary.totalItems ?? 0}
          subtitle="Available units across SKUs"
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

      {/* Recent Products Full-Width Card Grid (10 products) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Recent Products ({recentProducts.length})
          </h2>
          <Link
            to="/products"
            className="text-sm font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
          >
            View all ({totalProducts}) <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentProducts.length === 0 ? (
          <EmptyState
            title="No products yet"
            description="Add your first product to see it listed here."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {recentProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
