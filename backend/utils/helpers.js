const supabase = require('../config/supabase');

const STORAGE_BUCKET = 'product-images';

function mapProductRow(row) {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    categoryId: row.category_id,
    categoryName: row.categories?.name || '',
    description: row.description || '',
    price: Number(row.price),
    quantity: row.quantity,
    image: row.image || '',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCategoryRow(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapMovementRow(row) {
  return {
    id: row.id,
    productId: row.product_id,
    productName: row.product_name,
    sku: row.sku,
    type: row.type,
    quantity: row.quantity,
    previousStock: row.previous_stock,
    newStock: row.new_stock,
    reason: row.reason || '',
    createdAt: row.created_at,
  };
}

async function generateNextId(table, prefix, startNum) {
  const { data, error } = await supabase.from(table).select('id');
  if (error) throw error;

  let max = startNum - 1;
  for (const row of data || []) {
    const parts = String(row.id).split('-');
    const n = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(n) && n > max) {
      max = n;
    }
  }
  return `${prefix}-${max + 1}`;
}

async function resolveImageUrl(imageValue, productId) {
  const trimmed = String(imageValue || '').trim();
  if (!trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  const match = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return trimmed;

  const mime = match[1];
  const ext = mime.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
  const buffer = Buffer.from(match[2], 'base64');
  const filePath = `${productId}-${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, buffer, { contentType: mime, upsert: true });

  if (error) {
    // Fall back to storing the data URL if the storage bucket isn't created yet
    return trimmed;
  }

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
  return data?.publicUrl || trimmed;
}

module.exports = {
  mapProductRow,
  mapCategoryRow,
  mapMovementRow,
  generateNextId,
  resolveImageUrl,
};
