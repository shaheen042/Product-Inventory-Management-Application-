const express = require('express');
const supabase = require('../config/supabase');
const { generateNextId } = require('../utils/helpers');

const router = express.Router();

function mapInvoiceRow(row, items = []) {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone || '',
    customerAddress: row.customer_address || '',
    subtotal: Number(row.subtotal),
    gstRate: Number(row.gst_rate),
    gstAmount: Number(row.gst_amount),
    total: Number(row.total),
    status: row.status,
    createdAt: row.created_at,
    items: items.map((it) => ({
      id: it.id,
      productId: it.product_id,
      productName: it.product_name,
      sku: it.sku,
      quantity: it.quantity,
      unitPrice: Number(it.unit_price),
      lineTotal: Number(it.line_total),
    })),
  };
}

router.get('/', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim().toUpperCase();

    const { data: allInvoices, error: allErr } = await supabase
      .from('invoices')
      .select('*, invoice_items(*)')
      .order('created_at', { ascending: false });

    if (allErr) throw allErr;

    const mappedAll = (allInvoices || []).map((inv) =>
      mapInvoiceRow(inv, inv.invoice_items || [])
    );

    const summary = {
      totalInvoices: mappedAll.length,
      totalBilled: mappedAll.reduce((s, inv) => s + inv.total, 0),
      paidAmount: mappedAll
        .filter((inv) => inv.status === 'PAID')
        .reduce((s, inv) => s + inv.total, 0),
      pendingAmount: mappedAll
        .filter((inv) => inv.status === 'PENDING')
        .reduce((s, inv) => s + inv.total, 0),
    };

    let filtered = mappedAll;
    if (status === 'PAID' || status === 'PENDING') {
      filtered = filtered.filter((inv) => inv.status === status);
    }
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter(
        (inv) =>
          inv.id.toLowerCase().includes(term) ||
          inv.customerName.toLowerCase().includes(term) ||
          inv.customerPhone.toLowerCase().includes(term)
      );
    }

    res.json({ summary, invoices: filtered });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch invoices' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .select('*, invoice_items(*)')
      .eq('id', req.params.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(mapInvoiceRow(data, data.invoice_items || []));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to fetch invoice' });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      customerName,
      customerPhone = '',
      customerAddress = '',
      gstRate = 18,
      status = 'PAID',
      items = [],
    } = req.body;

    const trimmedCustomer = String(customerName || '').trim();
    if (!trimmedCustomer) {
      return res.status(400).json({ message: 'Customer name is required' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Add at least one product item' });
    }

    // Aggregate quantities per product to validate stock accurately
    const requestedTotals = new Map();
    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.productId || Number.isNaN(qty) || qty <= 0 || !Number.isInteger(qty)) {
        return res
          .status(400)
          .json({ message: 'Each item must have a valid product and positive whole quantity' });
      }
      requestedTotals.set(
        item.productId,
        (requestedTotals.get(item.productId) || 0) + qty
      );
    }

    const productIds = Array.from(requestedTotals.keys());
    const { data: dbProducts, error: prodErr } = await supabase
      .from('products')
      .select('*')
      .in('id', productIds);

    if (prodErr) throw prodErr;

    const productMap = new Map((dbProducts || []).map((p) => [p.id, p]));
    for (const [pid, totalQty] of requestedTotals.entries()) {
      const prod = productMap.get(pid);
      if (!prod) {
        return res.status(404).json({ message: `Product ${pid} not found` });
      }
      if (prod.quantity < totalQty) {
        return res.status(400).json({
          message: `Insufficient stock for ${prod.name}. Available: ${prod.quantity}`,
        });
      }
    }

    let subtotal = 0;
    const preparedItems = items.map((item) => {
      const prod = productMap.get(item.productId);
      const qty = Number(item.quantity);
      const unitPrice = Number(prod.price);
      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal += lineTotal;
      return {
        product_id: prod.id,
        product_name: prod.name,
        sku: prod.sku,
        quantity: qty,
        unit_price: unitPrice,
        line_total: lineTotal,
      };
    });

    const parsedGst = Math.max(0, Number(gstRate) || 0);
    const gstAmount = Number(((subtotal * parsedGst) / 100).toFixed(2));
    const total = Number((subtotal + gstAmount).toFixed(2));
    const invoiceId = await generateNextId('invoices', 'INV', 1001);

    const { data: insertedInvoice, error: invErr } = await supabase
      .from('invoices')
      .insert({
        id: invoiceId,
        customer_name: trimmedCustomer,
        customer_phone: String(customerPhone).trim(),
        customer_address: String(customerAddress).trim(),
        subtotal: Number(subtotal.toFixed(2)),
        gst_rate: parsedGst,
        gst_amount: gstAmount,
        total,
        status: status === 'PENDING' ? 'PENDING' : 'PAID',
      })
      .select('*')
      .single();

    if (invErr) throw invErr;

    const { data: insertedItems, error: itemsErr } = await supabase
      .from('invoice_items')
      .insert(preparedItems.map((it) => ({ ...it, invoice_id: invoiceId })))
      .select('*');

    if (itemsErr) throw itemsErr;

    // Deduct stock atomically for each product
    for (const [pid, totalQty] of requestedTotals.entries()) {
      const movementId = await generateNextId('stock_movements', 'MOV', 9001);
      const { error: rpcErr } = await supabase.rpc('adjust_inventory_stock', {
        p_product_id: pid,
        p_type: 'REDUCE',
        p_quantity: totalQty,
        p_reason: `Sales Invoice ${invoiceId}`,
        p_movement_id: movementId,
      });
      if (rpcErr) throw rpcErr;
    }

    res.status(201).json(mapInvoiceRow(insertedInvoice, insertedItems || []));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to create invoice' });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const nextStatus = req.body.status === 'PENDING' ? 'PENDING' : 'PAID';
    const { data, error } = await supabase
      .from('invoices')
      .update({ status: nextStatus })
      .eq('id', req.params.id)
      .select('*, invoice_items(*)')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json(mapInvoiceRow(data, data.invoice_items || []));
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to update invoice status' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .delete()
      .eq('id', req.params.id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({ message: 'Invoice not found' });
    }

    res.json({ message: 'Invoice deleted', id: data.id });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to delete invoice' });
  }
});

module.exports = router;
