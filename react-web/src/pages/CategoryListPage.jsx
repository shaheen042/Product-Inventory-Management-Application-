import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X } from 'lucide-react';
import { useCategories } from '../hooks/useCategories';
import { useDebounce } from '../hooks/useDebounce';
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { validateCategoryForm } from '../utils/validators';
import { useToast } from '../context/ToastContext';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import FormField from '../components/FormField';

const EMPTY_FORM = { name: '', description: '', status: 'ACTIVE' };

export default function CategoryListPage() {
  const { categories, setCategories, loading, error } = useCategories();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [targetDelete, setTargetDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const term = debouncedSearch.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.description || '').toLowerCase().includes(term)
    );
  }, [categories, debouncedSearch]);

  function openAddModal() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEditModal(category) {
    setEditing(category);
    setForm({
      name: category.name,
      description: category.description || '',
      status: category.status || 'ACTIVE',
    });
    setFormErrors({});
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const errs = validateCategoryForm(form);
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const updated = await updateCategory(editing.id, form);
        setCategories((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        showToast('Category updated.');
      } else {
        const created = await createCategory(form);
        setCategories((prev) => [...prev, created]);
        showToast('Category added.');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to save category.'), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!targetDelete) return;
    setDeleting(true);
    try {
      await deleteCategory(targetDelete.id);
      setCategories((prev) => prev.filter((c) => c.id !== targetDelete.id));
      showToast(`Deleted "${targetDelete.name}".`);
      setTargetDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not delete category.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  const columns = [
    {
      key: 'id',
      header: 'ID',
      render: (row) => <span className="font-mono text-xs text-slate-500">{row.id}</span>,
    },
    {
      key: 'name',
      header: 'Category Name',
      render: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => (
        <span className="text-slate-600">{row.description || '—'}</span>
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
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
            title="Edit"
          >
            <Pencil className="w-4 h-4" />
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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-black tracking-tight">Categories</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organize products into clear operational groups.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add category
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-3.5">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : error ? (
        <div className="bg-white border border-rose-200 rounded-lg p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No categories found"
          description={
            search
              ? 'No category matched your search.'
              : 'Create a category to start organizing products.'
          }
        />
      ) : (
        <DataTable columns={columns} rows={filtered} />
      )}

      {/* Add / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="bg-white border border-slate-200 rounded-lg shadow-lg max-w-md w-full p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit category' : 'Add category'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <FormField label="Category name" required error={formErrors.name} htmlFor="cat-name">
                <input
                  id="cat-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, name: e.target.value }));
                    setFormErrors({});
                  }}
                  placeholder="e.g. Peripherals"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <FormField label="Description" htmlFor="cat-desc">
                <textarea
                  id="cat-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="What belongs in this category?"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </FormField>

              <FormField label="Status" htmlFor="cat-status">
                <select
                  id="cat-status"
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </FormField>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-3.5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(targetDelete)}
        title="Delete category"
        message={`Delete "${targetDelete?.name}"? Categories currently assigned to products cannot be removed.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setTargetDelete(null)}
      />
    </div>
  );
}
