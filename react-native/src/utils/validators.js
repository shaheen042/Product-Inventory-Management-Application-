export function validateProduct(values, existingProducts = [], editingId = null) {
  const errors = {};

  if (!values.name || !values.name.trim()) {
    errors.name = 'Product name is required.';
  }

  const sku = (values.sku || '').trim().toUpperCase();
  if (!sku) {
    errors.sku = 'SKU code is required.';
  } else {
    const dup = existingProducts.find(
      (p) => p.sku.toUpperCase() === sku && p.id !== editingId
    );
    if (dup) {
      errors.sku = `SKU "${sku}" is already used by ${dup.name}.`;
    }
  }

  if (!values.categoryId) {
    errors.categoryId = 'Select a category.';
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
