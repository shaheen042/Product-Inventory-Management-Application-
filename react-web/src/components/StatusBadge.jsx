import React from 'react';

const STATUS_STYLES = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
  LOW: 'bg-amber-50 text-amber-700 border-amber-200',
  OUT: 'bg-rose-50 text-rose-700 border-rose-200',
  ADD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REDUCE: 'bg-rose-50 text-rose-700 border-rose-200',
  PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toUpperCase();
  const style = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded border ${style}`}
    >
      {label || status}
    </span>
  );
}
