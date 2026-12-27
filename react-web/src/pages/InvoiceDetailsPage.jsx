import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Printer } from 'lucide-react';
import {
  fetchInvoiceById,
  updateInvoiceStatus,
} from '../services/invoiceService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function InvoiceDetailsPage() {
  const { id } = useParams();
  const { showToast } = useToast();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchInvoiceById(id);
        if (active) setInvoice(data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Invoice not found.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleStatusToggle() {
    if (!invoice) return;
    const nextStatus = invoice.status === 'PAID' ? 'PENDING' : 'PAID';
    setUpdating(true);
    try {
      const updated = await updateInvoiceStatus(invoice.id, nextStatus);
      setInvoice(updated);
      showToast(`Invoice ${invoice.id} marked as ${nextStatus}.`);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update status.'), 'error');
    } finally {
      setUpdating(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading invoice..." />;
  }

  if (error || !invoice) {
    return (
      <div className="space-y-4">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to invoices
        </Link>
        <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error || 'Invoice not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      {/* Action bar (hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 print:hidden">
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to invoices
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={updating}
            onClick={handleStatusToggle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {invoice.status === 'PAID' ? 'Mark Pending' : 'Mark as Paid'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
          >
            <Printer className="w-4 h-4" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Printable Invoice Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm print:shadow-none print:border-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <img
              src="/stockpilot-icon.png"
              alt="Stock Pilot"
              className="w-9 h-9 rounded-lg object-contain"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Stock Pilot
              </h1>
              <p className="text-xs text-slate-500">Tax / Retail Invoice</p>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
              Invoice #{invoice.id}
            </p>
            <p className="text-sm text-slate-700 mt-0.5">
              Date: {formatDate(invoice.createdAt)}
            </p>
            <div className="mt-1.5 sm:flex sm:justify-end">
              <StatusBadge status={invoice.status} />
            </div>
          </div>
        </div>

        <div className="py-5 border-b border-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Bill To
          </p>
          <p className="mt-1.5 text-base font-semibold text-slate-900">
            {invoice.customerName}
          </p>
          {invoice.customerPhone && (
            <p className="text-sm text-slate-600">{invoice.customerPhone}</p>
          )}
          {invoice.customerAddress && (
            <p className="text-sm text-slate-600">{invoice.customerAddress}</p>
          )}
        </div>

        <div className="py-5 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-3">#</th>
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 pr-3">SKU</th>
                <th className="py-2.5 pr-3 text-right">Qty</th>
                <th className="py-2.5 pr-3 text-right">Rate</th>
                <th className="py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {(invoice.items || []).map((item, idx) => (
                <tr key={item.id || idx}>
                  <td className="py-3 pr-3 text-slate-500 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3 pr-3 font-medium text-slate-900">
                    {item.productName}
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs text-slate-600">
                    {item.sku}
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums">
                    {formatCurrency(item.unitPrice)}
                  </td>
                  <td className="py-3 text-right font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(item.lineTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="pt-4 border-t border-slate-200 flex justify-end">
          <div className="w-full sm:w-64 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>GST ({invoice.gstRate}%)</span>
              <span className="tabular-nums">{formatCurrency(invoice.gstAmount)}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatCurrency(invoice.total)}</span>
            </div>
          </div>
        </div>

        <p className="mt-8 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          Thank you for your business.
        </p>
      </div>
    </div>
  );
}
