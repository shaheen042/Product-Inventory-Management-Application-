const express = require('express');
const supabase = require('../config/supabase');
const { generateNextId, mapCategoryRow } = require('../utils/helpers');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();

    let query = supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: true });

    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json((data || []).map(mapCategoryRow));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch categories' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description = '', status = 'ACTIVE' } = req.body;
    const trimmedName = String(name || '').trim();

    if (!trimmedName) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const newId = await generateNextId('categories', 'cat', 101);
    const { data, error } = await supabase
      .from('categories')
      .insert({
        id: newId,
        name: trimmedName,
        description: String(description).trim(),
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ message: 'Category name already exists' });
      }
      throw error;
    }

    res.status(201).json(mapCategoryRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create category' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('categories')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!existing) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const {
      name = existing.name,
      description = existing.description,
      status = existing.status,
    } = req.body;

    const trimmedName = String(name).trim();
    if (!trimmedName) {
      return res.status(400).json({ message: 'Category name is required' });
    }

    const { data, error } = await supabase
      .from('categories')
      .update({
        name: trimmedName,
        description: String(description).trim(),
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      })
      .eq('id', existing.id)
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ message: 'Category name already exists' });
      }
      throw error;
    }

    res.json(mapCategoryRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update category' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('categories')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) {
      if (error.code === '23503') {
        return res.status(409).json({
          message:
            'Cannot delete a category that is assigned to existing products',
        });
      }
      throw error;
    }

    if (!data) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json({ message: 'Category deleted', id: data.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete category' });
  }
});

module.exports = router;
