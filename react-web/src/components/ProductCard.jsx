import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Pencil, Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { FALLBACK_IMAGE, formatCurrency } from '../utils/formatters';

export default function ProductCard({ product, onDelete }) {
  const isLow = product.quantity <= 10;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-sm transition-shadow flex flex-col">
      <Link
        to={`/products/${product.id}`}
        className="relative h-40 bg-slate-50/70 p-3 flex items-center justify-center border-b border-slate-100"
      >
        <img
          src={product.image || FALLBACK_IMAGE}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="max-h-full max-w-full object-contain"
        />
        <div className="absolute top-2.5 right-2.5">
          <StatusBadge status={product.status} />
        </div>
      </Link>

      <div className="p-3.5 flex-1 flex flex-col">
        <p className="text-base font-bold text-slate-900 tabular-nums">
          {formatCurrency(product.price)}
        </p>

        <Link
          to={`/products/${product.id}`}
          className="mt-1 text-sm font-semibold text-slate-900 hover:text-blue-600 line-clamp-1"
          title={product.name}
        >
          {product.name}
        </Link>

        <div className="mt-1.5 space-y-0.5 text-xs text-slate-500">
          <p className="truncate">
            Category: <span className="text-slate-700">{product.categoryName}</span>
          </p>
          <p>
            SKU: <span className="font-mono text-slate-700">{product.sku}</span>
          </p>
        </div>

        <div className="mt-auto pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <span
            className={`text-xs font-semibold tabular-nums ${
              product.quantity === 0
                ? 'text-rose-600'
                : isLow
                  ? 'text-amber-600'
                  : 'text-slate-700'
            }`}
          >
            Qty: {product.quantity}
          </span>

          <div className="flex items-center gap-1">
            <Link
              to={`/products/${product.id}`}
              className="p-1 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100"
              title="View details"
            >
              <Eye className="w-3.5 h-3.5" />
            </Link>
            <Link
              to={`/products/${product.id}/edit`}
              className="p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
              title="Edit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </Link>
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(product)}
                className="p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-rose-50"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
