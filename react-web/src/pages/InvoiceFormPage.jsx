import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { fetchProducts } from '../services/productService';
import { createInvoice } from '../services/invoiceService';
import { getErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import FormField from '../components/FormField';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency } from '../utils/formatters';

export default function InvoiceFormPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [status, setStatus] = useState('PAID');
  const [gstRate, setGstRate] = useState('18');
  const [lines, setLines] = useState([{ productId: '', quantity: '1' }]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const list = await fetchProducts();
        if (!active) return;
        const available = list.filter((p) => p.status === 'ACTIVE' && p.quantity > 0);
        setProducts(available);
        if (available.length > 0) {
          setLines([{ productId: available[0].id, quantity: '1' }]);
        }
      } catch (err) {
        if (active) setApiError(getErrorMessage(err, 'Failed to load products.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const totals = useMemo(() => {
    let subtotal = 0;
    for (const line of lines) {
      const prod = productMap.get(line.productId);
      const qty = Math.max(0, Number(line.quantity) || 0);
      if (prod) {
        subtotal += prod.price * qty;
      }
    }
    const rate = Math.max(0, Number(gstRate) || 0);
    const gstAmount = (subtotal * rate) / 100;
    return {
      subtotal,
      gstAmount,
      total: subtotal + gstAmount,
    };
  }, [lines, productMap, gstRate]);

  function addLine() {
    const defaultId = products[0]?.id || '';
    setLines((prev) => [...prev, { productId: defaultId, quantity: '1' }]);
  }

  function removeLine(idx) {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateLine(idx, field, val) {
    setLines((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row))
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');

    if (!customerName.trim()) {
      setApiError('Customer name is required.');
      return;
    }
    if (lines.length === 0) {
      setApiError('Add at least one product item.');
      return;
    }

    for (const line of lines) {
      const prod = productMap.get(line.productId);
      const qty = Number(line.quantity);
      if (!prod) {
        setApiError('Select a valid product for every row.');
        return;
      }
      if (Number.isNaN(qty) || qty <= 0 || !Number.isInteger(qty)) {
        setApiError('Quantity must be a positive whole number.');
        return;
      }
      if (qty > prod.quantity) {
        setApiError(
          `Insufficient stock for "${prod.name}". Available: ${prod.quantity}.`
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const created = await createInvoice({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        gstRate: Number(gstRate) || 0,
        status,
        items: lines.map((l) => ({
          productId: l.productId,
          quantity: Number(l.quantity),
        })),
      });
      showToast(`Invoice ${created.id} created and stock updated.`);
      navigate(`/invoices/${created.id}`);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to create invoice.');
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading invoice form..." />;
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div>
        <Link
          to="/invoices"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to invoices
        </Link>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">
          Create Invoice
        </h1>
      </div>

      {apiError && (
        <div className="px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
          {apiError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
      >
        {/* Customer Details */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
            Customer Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Customer Name" required>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </FormField>
            <FormField label="Phone Number">
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. +91 98201 44510"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </FormField>
            <FormField label="Payment Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              >
                <option value="PAID">PAID</option>
                <option value="PENDING">PENDING</option>
              </select>
            </FormField>
          </div>

          <FormField label="Billing Address">
            <input
              type="text"
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder="Flat/Shop no., street, city, PIN..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </FormField>
        </div>

        {/* Line Items */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
            Line Items
          </h2>

          <div className="space-y-3">
            {lines.map((line, idx) => {
              const prod = productMap.get(line.productId);
              const qty = Math.max(0, Number(line.quantity) || 0);
              const lineTotal = prod ? prod.price * qty : 0;

              return (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end p-3 rounded-lg bg-slate-50/70 border border-slate-200"
                >
                  <div className="sm:col-span-5">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Product
                    </label>
                    <select
                      value={line.productId}
                      onChange={(e) =>
                        updateLine(idx, 'productId', e.target.value)
                      }
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.sku})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Available
                    </label>
                    <div className="px-2.5 py-2 text-sm text-slate-600 bg-white border border-slate-200 rounded-md tabular-nums">
                      {prod ? `${prod.quantity}` : '—'}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={prod?.quantity || 9999}
                      step="1"
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(idx, 'quantity', e.target.value)
                      }
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-md bg-white tabular-nums"
                    />
                  </div>

                  <div className="sm:col-span-2 text-right">
                    <span className="block text-xs font-medium text-slate-600 mb-1">
                      Line Total
                    </span>
                    <div className="py-2 text-sm font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(lineTotal)}
                    </div>
                  </div>

                  <div className="sm:col-span-1 flex justify-end">
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded"
                        title="Remove line"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addLine}
            disabled={products.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" />
            Add item
          </button>
        </div>

        {/* Totals Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-4 border-t border-slate-200">
          <p className="text-xs text-slate-500">
            Saving this invoice will automatically deduct quantities from inventory.
          </p>

          <div className="w-full sm:w-72 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium tabular-nums">
                {formatCurrency(totals.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>GST (%)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                  className="w-16 px-2 py-1 text-right text-xs border border-slate-300 rounded bg-white tabular-nums"
                />
                <span className="text-xs text-slate-700 tabular-nums">
                  {formatCurrency(totals.gstAmount)}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold text-slate-900">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatCurrency(totals.total)}</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
          <Link
            to="/invoices"
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting || products.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
