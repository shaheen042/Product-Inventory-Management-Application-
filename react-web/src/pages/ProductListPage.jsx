import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Eye, Pencil, Trash2 } from 'lucide-react';
import { useProducts } from '../hooks/useProducts';
import { useCategories } from '../hooks/useCategories';
import { useDebounce } from '../hooks/useDebounce';
import { deleteProduct } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { FALLBACK_IMAGE, formatCurrency } from '../utils/formatters';

export default function ProductListPage() {
  const { products, setProducts, loading, error } = useProducts();
  const { categories } = useCategories();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [targetDelete, setTargetDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 200);

  const filteredProducts = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term);
      const matchesCategory = !categoryFilter || p.categoryId === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, debouncedSearch, categoryFilter]);

  async function handleConfirmDelete() {
    if (!targetDelete) return;
    setDeleting(true);
    try {
      await deleteProduct(targetDelete.id);
      setProducts((prev) => prev.filter((item) => item.id !== targetDelete.id));
      showToast(`Deleted "${targetDelete.name}".`);
      setTargetDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete product.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img
            src={row.image || FALLBACK_IMAGE}
            alt={row.name}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_IMAGE;
            }}
            className="w-10 h-10 rounded-md object-cover border border-slate-200 bg-slate-100 shrink-0"
          />
          <div>
            <Link
              to={`/products/${row.id}`}
              className="font-medium text-slate-900 hover:text-blue-600"
            >
              {row.name}
            </Link>
            <p className="text-xs text-slate-500">{row.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (row) => <span className="font-mono text-xs text-slate-700">{row.sku}</span>,
    },
    { key: 'categoryName', header: 'Category' },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      render: (row) => <span className="tabular-nums">{formatCurrency(row.price)}</span>,
    },
    {
      key: 'quantity',
      header: 'Stock',
      align: 'right',
      render: (row) => (
        <span
          className={`tabular-nums font-medium ${
            row.quantity <= 10 ? 'text-amber-700' : 'text-slate-800'
          }`}
        >
          {row.quantity}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <Link
            to={`/products/${row.id}`}
            className="p-1.5 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100"
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <Link
            to={`/products/${row.id}/edit`}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
            title="Edit"
          >
            <Pencil className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setTargetDelete(row)}
            className="p-1.5 text-slate-500 hover:text-rose-600 rounded hover:bg-rose-50"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage catalog items, pricing, and availability.
          </p>
        </div>
        <Link
          to="/products/new"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add product
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="sm:w-52 px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading products..." />
      ) : error ? (
        <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          title="No products found"
          description={
            search || categoryFilter
              ? 'Try clearing your search or category filter.'
              : 'Get started by adding your first product.'
          }
          action={
            !search &&
            !categoryFilter && (
              <Link
                to="/products/new"
                className="inline-flex items-center px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                Add product
              </Link>
            )
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden md:block">
            <DataTable columns={columns} rows={filteredProducts} />
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {filteredProducts.map((row) => (
              <div
                key={row.id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={row.image || FALLBACK_IMAGE}
                      alt={row.name}
                      onError={(e) => {
                        e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                      className="w-12 h-12 rounded-md object-cover border border-slate-200 bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <Link
                        to={`/products/${row.id}`}
                        className="text-sm font-semibold text-slate-900 block truncate"
                      >
                        {row.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {row.sku} · {row.categoryName}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={row.status} />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
                  <div className="flex items-center gap-4">
                    <span className="font-medium text-slate-900 tabular-nums">
                      {formatCurrency(row.price)}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      Stock: {row.quantity}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/products/${row.id}/edit`}
                      className="text-xs font-medium text-blue-600"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setTargetDelete(row)}
                      className="text-xs font-medium text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(targetDelete)}
        title="Delete product"
        message={`Are you sure you want to delete "${targetDelete?.name}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
