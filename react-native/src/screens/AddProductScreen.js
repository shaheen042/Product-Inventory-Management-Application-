import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { createProduct, fetchProducts } from '../services/productService';
import { fetchCategories } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { validateProduct } from '../utils/validators';
import ProductFormBody from '../components/ProductFormBody';
import LoadingState from '../components/LoadingState';

export default function AddProductScreen() {
  const navigation = useNavigation();
  const [values, setValues] = useState({
    name: '',
    sku: '',
    categoryId: '',
    description: '',
    price: '',
    quantity: '0',
    image: '',
    status: 'ACTIVE',
  });
  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState([]);
  const [existingProducts, setExistingProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [cats, prods] = await Promise.all([
          fetchCategories(),
          fetchProducts(),
        ]);
        if (!active) return;
        setCategories(cats);
        setExistingProducts(prods);
        if (cats.length > 0) {
          setValues((prev) => ({ ...prev, categoryId: cats[0].id }));
        }
      } catch (err) {
        if (active) setApiError(getErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  function handleChange(field, val) {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  async function handleSubmit() {
    const errs = validateProduct(values, existingProducts);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      await createProduct({
        ...values,
        sku: values.sku.trim().toUpperCase(),
        price: Number(values.price),
        quantity: Number(values.quantity),
      });
      Alert.alert('Saved', 'Product created successfully.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setApiError(getErrorMessage(err, 'Failed to create product.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingState message="Preparing form..." />;
  }

  return (
    <ProductFormBody
      values={values}
      errors={errors}
      categories={categories}
      apiError={apiError}
      submitting={submitting}
      submitLabel="Create Product"
      onChange={handleChange}
      onSubmit={handleSubmit}
    />
  );
}
