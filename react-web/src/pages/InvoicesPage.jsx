import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  FileText,
  IndianRupee,
  Clock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deleteInvoice,
  fetchInvoices,
  updateInvoiceStatus,
} from '../services/invoiceService';
import { getErrorMessage } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/ToastContext';
import StatCard from '../components/StatCard';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function InvoicesPage() {
  const { showToast } = useToast();
  const [data, setData] = useState({ summary: {}, invoices: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 200);

  const [targetDelete, setTargetDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchInvoices();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load invoices.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    return (data.invoices || []).filter((inv) => {
      const matchesStatus = !statusFilter || inv.status === statusFilter;
      const matchesSearch =
        !term ||
        inv.id.toLowerCase().includes(term) ||
        inv.customerName.toLowerCase().includes(term) ||
        (inv.customerPhone || '').toLowerCase().includes(term);
      return matchesStatus && matchesSearch;
    });
  }, [data.invoices, debouncedSearch, statusFilter]);

  async function handleTogglePaid(inv) {
    const nextStatus = inv.status === 'PAID' ? 'PENDING' : 'PAID';
    try {
      await updateInvoiceStatus(inv.id, nextStatus);
      showToast(`Invoice ${inv.id} marked as ${nextStatus}.`);
      await loadInvoices();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update status.'), 'error');
    }
  }

  async function handleConfirmDelete() {
    if (!targetDelete) return;
    setDeleting(true);
    try {
      await deleteInvoice(targetDelete.id);
      showToast(`Deleted invoice ${targetDelete.id}.`);
      setTargetDelete(null);
      await loadInvoices();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete invoice.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const summary = data.summary || {};

  const columns = [
    {
      key: 'id',
      header: 'Invoice #',
      render: (row) => (
        <Link
          to={`/invoices/${row.id}`}
          className="font-mono text-xs font-semibold text-blue-600 hover:underline"
        >
          {row.id}
        </Link>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.customerName}</p>
          {row.customerPhone && (
            <p className="text-xs text-slate-500">{row.customerPhone}</p>
          )}
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (row) => (
        <span className="text-slate-600">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      render: (row) => (
        <span className="text-slate-600 tabular-nums">
          {row.items?.length || 0} items
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (row) => (
        <span className="font-semibold text-slate-900 tabular-nums">
          {formatCurrency(row.total)}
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
            to={`/invoices/${row.id}`}
            className="p-1.5 text-slate-500 hover:text-blue-600 rounded hover:bg-slate-100"
            title="View / Print"
          >
            <Eye className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => handleTogglePaid(row)}
            className="p-1.5 text-slate-500 hover:text-emerald-600 rounded hover:bg-emerald-50"
            title={row.status === 'PAID' ? 'Mark Pending' : 'Mark Paid'}
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Invoices</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage customer bills, payments, and GST totals.
          </p>
        </div>
        <Link
          to="/invoices/new"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create invoice
        </Link>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Invoices"
          value={summary.totalInvoices ?? 0}
          subtitle="Generated bills"
          icon={FileText}
          tone="blue"
        />
        <StatCard
          title="Total Billed"
          value={formatCurrency(summary.totalBilled ?? 0)}
          subtitle="Including GST"
          icon={IndianRupee}
          tone="indigo"
        />
        <StatCard
          title="Paid Amount"
          value={formatCurrency(summary.paidAmount ?? 0)}
          subtitle="Settled invoices"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          title="Pending"
          value={formatCurrency(summary.pendingAmount ?? 0)}
          subtitle="Awaiting payment"
          icon={Clock}
          tone="amber"
        />
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice #, customer name, or phone..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="sm:w-48 px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
        >
          <option value="">All statuses</option>
          <option value="PAID">PAID</option>
          <option value="PENDING">PENDING</option>
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading invoices..." />
      ) : error ? (
        <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No invoices found"
          description={
            search || statusFilter
              ? 'Try clearing your search or status filter.'
              : 'Create your first invoice to bill a customer and deduct stock.'
          }
          action={
            !search &&
            !statusFilter && (
              <Link
                to="/invoices/new"
                className="inline-flex items-center px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
              >
                Create invoice
              </Link>
            )
          }
        />
      ) : (
        <DataTable columns={columns} rows={filtered} />
      )}

      <ConfirmModal
        open={Boolean(targetDelete)}
        title="Delete invoice"
        message={`Are you sure you want to delete invoice ${targetDelete?.id}?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
