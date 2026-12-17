import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { deleteProduct, fetchProductById } from '../services/productService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import { FALLBACK_IMAGE, formatCurrency, formatDateTime } from '../utils/formatters';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchProductById(id);
        if (active) setProduct(data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Product not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteProduct(id);
      showToast(`Deleted "${product.name}".`);
      navigate('/products');
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete product.'), 'error');
      setDeleting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading product details..." />;
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to products
        </Link>
        <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error || 'Product not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to products
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            to={`/products/${product.id}/edit`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Pencil className="w-4 h-4" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-3">
          <div className="bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 p-6 flex items-center justify-center">
            <img
              src={product.image || FALLBACK_IMAGE}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMAGE;
              }}
              className="w-full max-w-[260px] aspect-square object-cover rounded-lg border border-slate-200 bg-white"
            />
          </div>

          <div className="md:col-span-2 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-slate-500">{product.id}</p>
                <h1 className="mt-1 text-xl font-semibold text-slate-900">
                  {product.name}
                </h1>
              </div>
              <StatusBadge status={product.status} />
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {product.description || 'No description provided.'}
            </p>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
              <div>
                <dt className="text-xs text-slate-500">SKU Code</dt>
                <dd className="mt-1 text-sm font-mono font-medium text-slate-900">
                  {product.sku}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Category</dt>
                <dd className="mt-1 text-sm font-medium text-slate-900">
                  {product.categoryName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Unit Price</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(product.price)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Available Quantity</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
                  {product.quantity} units
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Last Updated</dt>
                <dd className="mt-1 text-xs text-slate-700">
                  {formatDateTime(product.updatedAt)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete product"
        message={`Are you sure you want to delete "${product.name}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
