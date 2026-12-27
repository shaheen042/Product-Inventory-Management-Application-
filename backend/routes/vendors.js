const express = require('express');
const supabase = require('../config/supabase');
const { generateNextId, resolveImageUrl } = require('../utils/helpers');

const router = express.Router();

function mapVendorRow(row) {
  return {
    id: row.id,
    shopName: row.shop_name || row.name,
    name: row.name,
    contactNo: row.contact_no,
    address: row.address || '',
    category: row.category || '',
    image: row.image || '',
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    status: row.status,
    createdAt: row.created_at,
  };
}

router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    let query = supabase
      .from('vendors')
      .select('*')
      .order('created_at', { ascending: true });

    if (search) {
      query = query.or(
        `shop_name.ilike.%${search}%,name.ilike.%${search}%,contact_no.ilike.%${search}%,address.ilike.%${search}%,category.ilike.%${search}%`
      );
    }

    const { data, error } = await query;
    if (error) throw error;

    res.json((data || []).map(mapVendorRow));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch vendors' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      shopName = '',
      name,
      contactNo,
      address = '',
      category = '',
      image = '',
      latitude = null,
      longitude = null,
      status = 'ACTIVE',
    } = req.body;

    const trimmedShop = String(shopName || '').trim();
    const trimmedName = String(name || '').trim();
    const trimmedContact = String(contactNo || '').trim();

    if (!trimmedShop && !trimmedName) {
      return res
        .status(400)
        .json({ message: 'Shop name or vendor name is required' });
    }
    if (!trimmedContact) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    const newId = await generateNextId('vendors', 'VND', 101);
    const resolvedImage = await resolveImageUrl(image, newId);

    const { data, error } = await supabase
      .from('vendors')
      .insert({
        id: newId,
        shop_name: trimmedShop || trimmedName,
        name: trimmedName || trimmedShop,
        contact_no: trimmedContact,
        address: String(address).trim(),
        category: String(category).trim(),
        image: resolvedImage,
        latitude: latitude !== null && latitude !== '' ? Number(latitude) : null,
        longitude: longitude !== null && longitude !== '' ? Number(longitude) : null,
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      })
      .select('*')
      .single();

    if (error) throw error;
    res.status(201).json(mapVendorRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create vendor' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('vendors')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (!existing) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const {
      shopName = existing.shop_name,
      name = existing.name,
      contactNo = existing.contact_no,
      address = existing.address,
      category = existing.category,
      image = existing.image,
      latitude = existing.latitude,
      longitude = existing.longitude,
      status = existing.status,
    } = req.body;

    const trimmedShop = String(shopName || '').trim();
    const trimmedName = String(name || '').trim();
    const trimmedContact = String(contactNo || '').trim();

    if (!trimmedShop && !trimmedName) {
      return res
        .status(400)
        .json({ message: 'Shop name or vendor name is required' });
    }
    if (!trimmedContact) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    const resolvedImage = await resolveImageUrl(image, existing.id);

    const { data, error } = await supabase
      .from('vendors')
      .update({
        shop_name: trimmedShop || trimmedName,
        name: trimmedName || trimmedShop,
        contact_no: trimmedContact,
        address: String(address).trim(),
        category: String(category).trim(),
        image: resolvedImage,
        latitude: latitude !== null && latitude !== '' ? Number(latitude) : null,
        longitude: longitude !== null && longitude !== '' ? Number(longitude) : null,
        status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
      })
      .eq('id', existing.id)
      .select('*')
      .single();

    if (error) throw error;
    res.json(mapVendorRow(data));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update vendor' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('vendors')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    res.json({ message: 'Vendor deleted', id: data.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete vendor' });
  }
});

module.exports = router;
