const express = require('express');
const supabase = require('../config/supabase');
const {
  generateNextId,
  mapMovementRow,
  mapProductRow,
} = require('../utils/helpers');

const router = express.Router();
const LOW_STOCK_THRESHOLD = 10;

router.get('/', async (req, res) => {
  try {
    const [productsRes, categoriesRes, movementsRes] = await Promise.all([
      supabase
        .from('products')
        .select('*, categories(name)')
        .order('updated_at', { ascending: false }),
      supabase.from('categories').select('id', { count: 'exact', head: true }),
      supabase
        .from('stock_movements')
        .select('*')
        .order('created_at', { ascending: false }),
    ]);

    if (productsRes.error) throw productsRes.error;
    if (categoriesRes.error) throw categoriesRes.error;
    if (movementsRes.error) throw movementsRes.error;

    const products = (productsRes.data || []).map(mapProductRow);
    const lowStockProducts = products.filter(
      (p) => p.quantity <= LOW_STOCK_THRESHOLD
    );
    const totalItems = products.reduce((sum, p) => sum + p.quantity, 0);
    const totalValue = products.reduce(
      (sum, p) => sum + p.price * p.quantity,
      0
    );
    const activeCount = products.filter((p) => p.status === 'ACTIVE').length;
    const movements = (movementsRes.data || []).map(mapMovementRow);

    res.json({
      summary: {
        totalProducts: products.length,
        totalCategories: categoriesRes.count || 0,
        totalItems,
        totalValue,
        activeCount,
        inactiveCount: products.length - activeCount,
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts,
      movements,
      products,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to load inventory' });
  }
});

router.post('/adjust', async (req, res) => {
  try {
    const { productId, type, quantity, reason = '' } = req.body;
    const amount = Number(quantity);

    if (!productId) {
      return res.status(400).json({ message: 'Product selection is required' });
    }
    if (type !== 'ADD' && type !== 'REDUCE') {
      return res
        .status(400)
        .json({ message: 'Adjustment type must be ADD or REDUCE' });
    }
    if (Number.isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
      return res
        .status(400)
        .json({ message: 'Quantity must be a positive whole number' });
    }

    const movementId = await generateNextId('stock_movements', 'MOV', 9001);
    const { data, error } = await supabase.rpc('adjust_inventory_stock', {
      p_product_id: productId,
      p_type: type,
      p_quantity: amount,
      p_reason: String(reason).trim(),
      p_movement_id: movementId,
    });

    if (error) {
      const msg = error.message || 'Stock adjustment failed';
      if (msg.includes('not found')) {
        return res.status(404).json({ message: msg });
      }
      if (msg.includes('Insufficient stock') || msg.includes('must be')) {
        return res.status(400).json({ message: msg });
      }
      throw error;
    }

    res.status(201).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message || 'Stock adjustment failed' });
  }
});

module.exports = router;
