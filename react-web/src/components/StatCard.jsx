import React from 'react';

const TONES = {
  primary: {
    card: 'bg-sky-50 border-sky-200 border-t-4 border-t-sky-500',
    title: 'text-sky-800',
    value: 'text-slate-900',
    subtitle: 'text-sky-700/80',
    icon: 'text-sky-600 bg-sky-100 ring-1 ring-sky-200',
  },
  blue: {
    card: 'bg-blue-50 border-blue-200 border-t-4 border-t-blue-500',
    title: 'text-blue-800',
    value: 'text-slate-900',
    subtitle: 'text-blue-700/80',
    icon: 'text-blue-600 bg-blue-100 ring-1 ring-blue-200',
  },
  indigo: {
    card: 'bg-indigo-50 border-indigo-200 border-t-4 border-t-indigo-500',
    title: 'text-indigo-800',
    value: 'text-slate-900',
    subtitle: 'text-indigo-700/80',
    icon: 'text-indigo-600 bg-indigo-100 ring-1 ring-indigo-200',
  },
  emerald: {
    card: 'bg-emerald-50 border-emerald-200 border-t-4 border-t-emerald-500',
    title: 'text-emerald-800',
    value: 'text-slate-900',
    subtitle: 'text-emerald-700/80',
    icon: 'text-emerald-600 bg-emerald-100 ring-1 ring-emerald-200',
  },
  amber: {
    card: 'bg-amber-50 border-amber-200 border-t-4 border-t-amber-500',
    title: 'text-amber-800',
    value: 'text-slate-900',
    subtitle: 'text-amber-700/80',
    icon: 'text-amber-600 bg-amber-100 ring-1 ring-amber-200',
  },
  neutral: {
    card: 'bg-white border-slate-200',
    title: 'text-slate-500',
    value: 'text-slate-900',
    subtitle: 'text-slate-500',
    icon: 'text-slate-600 bg-slate-100',
  },
};

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'neutral' }) {
  const style = TONES[tone] || TONES.neutral;

  return (
    <div
      className={`border rounded-xl p-5 shadow-sm hover:shadow transition-shadow ${style.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-xs font-semibold uppercase tracking-wider ${style.title}`}>
            {title}
          </p>
          <p className={`mt-2.5 text-2xl font-bold tabular-nums tracking-tight ${style.value}`}>
            {value}
          </p>
          {subtitle && (
            <p className={`mt-1.5 text-xs font-medium ${style.subtitle}`}>
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-xl shrink-0 ${style.icon}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </div>
  );
}
