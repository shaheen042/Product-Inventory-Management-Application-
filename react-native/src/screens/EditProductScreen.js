import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  fetchProductById,
  fetchProducts,
  updateProduct,
} from '../services/productService';
import { fetchCategories } from '../services/categoryService';
import { getErrorMessage } from '../services/api';
import { validateProduct } from '../utils/validators';
import ProductFormBody from '../components/ProductFormBody';
import LoadingState from '../components/LoadingState';

export default function EditProductScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { productId } = route.params;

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
        const [prod, cats, prods] = await Promise.all([
          fetchProductById(productId),
          fetchCategories(),
          fetchProducts(),
        ]);
        if (!active) return;
        setCategories(cats);
        setExistingProducts(prods);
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
  }, [productId]);

  function handleChange(field, val) {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  async function handleSubmit() {
    const errs = validateProduct(values, existingProducts, productId);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    setApiError('');
    try {
      await updateProduct(productId, {
        ...values,
        sku: values.sku.trim().toUpperCase(),
        price: Number(values.price),
        quantity: Number(values.quantity),
      });
      Alert.alert('Updated', 'Product changes saved.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      setApiError(getErrorMessage(err, 'Failed to update product.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingState message="Loading product..." />;
  }

  return (
    <ProductFormBody
      values={values}
      errors={errors}
      categories={categories}
      apiError={apiError}
      submitting={submitting}
      submitLabel="Save Changes"
      onChange={handleChange}
      onSubmit={handleSubmit}
    />
  );
}
