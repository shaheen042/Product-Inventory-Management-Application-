export function validateProductForm(values, existingProducts = [], editingId = null) {
  const errors = {};

  if (!values.name || !values.name.trim()) {
    errors.name = 'Product name is required.';
  }

  const normalizedSku = (values.sku || '').trim().toUpperCase();
  if (!normalizedSku) {
    errors.sku = 'SKU code is required.';
  } else {
    const duplicate = existingProducts.find(
      (p) => p.sku.toUpperCase() === normalizedSku && p.id !== editingId
    );
    if (duplicate) {
      errors.sku = `SKU "${normalizedSku}" is already used by ${duplicate.name}.`;
    }
  }

  if (!values.categoryId) {
    errors.categoryId = 'Please select a category.';
  }

  const price = Number(values.price);
  if (values.price === '' || Number.isNaN(price) || price <= 0) {
    errors.price = 'Price must be greater than zero.';
  }

  const qty = Number(values.quantity);
  if (values.quantity === '' || Number.isNaN(qty) || qty < 0) {
    errors.quantity = 'Quantity cannot be negative.';
  } else if (!Number.isInteger(qty)) {
    errors.quantity = 'Quantity must be a whole number.';
  }

  return errors;
}

export function validateCategoryForm(values) {
  const errors = {};
  if (!values.name || !values.name.trim()) {
    errors.name = 'Category name is required.';
  }
  return errors;
}
