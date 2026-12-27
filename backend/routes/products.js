const express = require('express');
const supabase = require('../config/supabase');
const {
  generateNextId,
  mapProductRow,
  resolveImageUrl,
} = require('../utils/helpers');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const categoryId = String(req.query.categoryId || '').trim();

    let query = supabase
      .from('products')
      .select('*, categories(name)')
      .order('updated_at', { ascending: false });

    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }
    if (search) {
      query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json((data || []).map(mapProductRow));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch products' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name)')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(mapProductRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch product' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      name,
      sku,
      categoryId,
      description = '',
      price,
      quantity,
      image = '',
      status = 'ACTIVE',
    } = req.body;

    const trimmedName = String(name || '').trim();
    const trimmedSku = String(sku || '').trim().toUpperCase();
    const numPrice = Number(price);
    const numQty = Number(quantity);

    if (!trimmedName) {
      return res.status(400).json({ message: 'Product name is required' });
    }
    if (!trimmedSku) {
      return res.status(400).json({ message: 'SKU code is required' });
    }
    if (Number.isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ message: 'Price must be greater than zero' });
    }
    if (Number.isNaN(numQty) || numQty < 0) {
      return res.status(400).json({ message: 'Quantity cannot be negative' });
    }

    const { data: category, error: catErr } = await supabase
      .from('categories')
      .select('id, name')
      .eq('id', categoryId)
      .maybeSingle();

    if (catErr) throw catErr;
    if (!category) {
      return res.status(400).json({ message: 'Please select a valid category' });
    }

    const newId = await generateNextId('products', 'PRD', 1001);
    const resolvedImage = await resolveImageUrl(image, newId);
    const now = new Date().toISOString();

    const { data, error } = await supabase
      .from('products')
      .insert({
        id: newId,
        name: trimmedName,
        sku: trimmedSku,
        category_id: category.id,
        description: String(description).trim(),
        price: numPrice,
        quantity: Math.floor(numQty),
        image: resolvedImage,
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        created_at: now,
        updated_at: now,
      })
      .select('*, categories(name)')
      .single();

    if (error) {
      if (error.code === '23505') {
        return res
          .status(409)
          .json({ message: 'A product with this SKU already exists' });
      }
      throw error;
    }

    res.status(201).json(mapProductRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create product' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('products')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const {
      name,
      sku,
      categoryId,
      description = existing.description,
      price,
      quantity,
      image = existing.image,
      status = existing.status,
    } = req.body;

    const trimmedName = String(name ?? existing.name).trim();
    const trimmedSku = String(sku ?? existing.sku).trim().toUpperCase();
    const numPrice = Number(price ?? existing.price);
    const numQty = Number(quantity ?? existing.quantity);

    if (!trimmedName) {
      return res.status(400).json({ message: 'Product name is required' });
    }
    if (!trimmedSku) {
      return res.status(400).json({ message: 'SKU code is required' });
    }
    if (Number.isNaN(numPrice) || numPrice <= 0) {
      return res.status(400).json({ message: 'Price must be greater than zero' });
    }
    if (Number.isNaN(numQty) || numQty < 0) {
      return res.status(400).json({ message: 'Quantity cannot be negative' });
    }

    const targetCatId = categoryId || existing.category_id;
    const { data: category, error: catErr } = await supabase
      .from('categories')
      .select('id')
      .eq('id', targetCatId)
      .maybeSingle();

    if (catErr) throw catErr;
    if (!category) {
      return res.status(400).json({ message: 'Please select a valid category' });
    }

    const resolvedImage = await resolveImageUrl(image, existing.id);

    const { data, error } = await supabase
      .from('products')
      .update({
        name: trimmedName,
        sku: trimmedSku,
        category_id: category.id,
        description: String(description).trim(),
        price: numPrice,
        quantity: Math.floor(numQty),
        image: resolvedImage,
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*, categories(name)')
      .single();

    if (error) {
      if (error.code === '23505') {
        return res
          .status(409)
          .json({ message: 'A product with this SKU already exists' });
      }
      throw error;
    }

    res.json(mapProductRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update product' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('products')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product deleted', id: data.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete product' });
  }
});

module.exports = router;
