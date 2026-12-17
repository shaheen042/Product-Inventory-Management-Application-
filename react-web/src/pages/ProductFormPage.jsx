import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Upload, X } from 'lucide-react';
import {
  createProduct,
  fetchProductById,
  fetchProducts,
  updateProduct,
} from '../services/productService';
import { fetchCategories } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { validateProductForm } from '../utils/validators';
import { useToast } from '../context/ToastContext';
import FormField from '../components/FormField';
import LoadingSpinner from '../components/LoadingSpinner';
import { FALLBACK_IMAGE } from '../utils/formatters';

const INITIAL_VALUES = {
  name: '',
  sku: '',
  categoryId: '',
  description: '',
  price: '',
  quantity: '0',
  image: '',
  status: 'ACTIVE',
};

export default function ProductFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);
  const [existingProducts, setExistingProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');
  const [imageError, setImageError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setApiError('');
      try {
        const [cats, prods] = await Promise.all([
          fetchCategories(),
          fetchProducts(),
        ]);
        if (!active) return;

        setCategories(cats);
        setExistingProducts(prods);

        if (isEditing) {
          const prod = await fetchProductById(id);
          if (!active) return;
          setValues({
            name: prod.name || '',
            sku: prod.sku || '',
            categoryId: prod.categoryId || '',
            description: prod.description || '',
            price: String(prod.price ?? ''),
            quantity: String(prod.quantity ?? 0),
            image: prod.image || '',
            status: prod.status || 'ACTIVE',
          });
        } else if (cats.length > 0) {
          setValues((prev) => ({ ...prev, categoryId: cats[0].id }));
        }
      } catch (err) {
        if (active) setApiError(getErrorMessage(err, 'Failed to load form data.'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  function handleChange(field, value) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageError('');
    if (!file.type.startsWith('image/')) {
      setImageError('Please select a valid image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Image size must be 5 MB or less.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        handleChange('image', compressed);
      };
      img.onerror = () => handleChange('image', reader.result);
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function clearImage() {
    handleChange('image', '');
    setImageError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateProductForm(values, existingProducts, id);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      const payload = {
        ...values,
        sku: values.sku.trim().toUpperCase(),
        price: Number(values.price),
        quantity: Number(values.quantity),
      };

      if (isEditing) {
        await updateProduct(id, payload);
        showToast('Product updated.');
        navigate(`/products/${id}`);
      } else {
        const created = await createProduct(payload);
        showToast('Product added.');
        navigate(`/products/${created.id}`);
      }
    } catch (err) {
      const msg = getErrorMessage(err, 'Unable to save product.');
      setApiError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading product form..." />;
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to products
        </Link>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">
          {isEditing ? 'Edit product' : 'Add product'}
        </h1>
      </div>

      {apiError && (
        <div className="px-4 py-3 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md">
          {apiError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <FormField label="Product name" required error={errors.name} htmlFor="name">
            <input
              id="name"
              type="text"
              value={values.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g. boAt Rockerz 255 Pro+ Neckband"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </FormField>

          <FormField
            label="SKU code"
            required
            error={errors.sku}
            hint="Must be unique across all products"
            htmlFor="sku"
          >
            <input
              id="sku"
              type="text"
              value={values.sku}
              onChange={(e) => handleChange('sku', e.target.value)}
            placeholder="e.g. ELEC-1021"
              className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <FormField label="Category" required error={errors.categoryId} htmlFor="categoryId">
            <select
              id="categoryId"
              value={values.categoryId}
              onChange={(e) => handleChange('categoryId', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Price (INR)" required error={errors.price} htmlFor="price">
            <input
              id="price"
              type="number"
              step="0.01"
              min="0.01"
              value={values.price}
              onChange={(e) => handleChange('price', e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </FormField>

          <FormField label="Available quantity" required error={errors.quantity} htmlFor="quantity">
            <input
              id="quantity"
              type="number"
              min="0"
              step="1"
              value={values.quantity}
              onChange={(e) => handleChange('quantity', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </FormField>
        </div>

        <FormField label="Description" htmlFor="description">
          <textarea
            id="description"
            rows={3}
            value={values.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Brief specifications, dimensions, or notes..."
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-start">
          <div className="sm:col-span-2 space-y-2.5">
            <FormField
              label="Product image"
              error={imageError}
              hint="Paste an image URL or upload a photo from your device (max 5 MB)"
              htmlFor="image"
            >
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="image"
                  type="url"
                  value={values.image.startsWith('data:') ? '' : values.image}
                  onChange={(e) => {
                    setImageError('');
                    handleChange('image', e.target.value);
                  }}
                  placeholder={
                    values.image.startsWith('data:')
                      ? 'Uploaded image from device'
                      : 'https://...'
                  }
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  Upload photo
                </button>
              </div>
            </FormField>
          </div>

          <FormField label="Product status" htmlFor="status">
            <select
              id="status"
              value={values.status}
              onChange={(e) => handleChange('status', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </FormField>
        </div>

        {values.image && (
          <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 border border-slate-200 rounded-md">
            <div className="flex items-center gap-3">
              <img
                src={values.image}
                alt="Preview"
                onError={(e) => {
                  e.currentTarget.src = FALLBACK_IMAGE;
                }}
                className="w-14 h-14 rounded object-cover border border-slate-200 bg-white"
              />
              <span className="text-xs text-slate-600">
                {values.image.startsWith('data:') ? 'Uploaded from device' : 'Image preview'}
              </span>
            </div>
            <button
              type="button"
              onClick={clearImage}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-600 px-2 py-1"
            >
              <X className="w-3.5 h-3.5" />
              Remove
            </button>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
          <Link
            to="/products"
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : isEditing
                ? 'Save changes'
                : 'Create product'}
          </button>
        </div>
      </form>
    </div>
  );
}
