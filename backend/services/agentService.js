const { GoogleGenAI, Type } = require('@google/genai');
const supabase = require('../config/supabase');
const { generateNextId, mapProductRow } = require('../utils/helpers');

const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = [
  PRIMARY_MODEL,
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

const LOW_STOCK_THRESHOLD = 10;

async function generateWithFallback(ai, params) {
  let lastError;
  for (const model of FALLBACK_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({ ...params, model });
      } catch (err) {
        lastError = err;
        const msg = String(err?.message || '');
        const status = err?.status || err?.code;
        const isTransient =
          status === 503 ||
          status === 429 ||
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('high demand');
        const isNotFound = status === 404 || msg.includes('NOT_FOUND') || msg.includes('404');

        if (isNotFound) break; // try next fallback model immediately
        if (isTransient && attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        if (isTransient) break; // try next fallback model
        throw err;
      }
    }
  }
  throw lastError || new Error('All AI models are temporarily busy. Please try again.');
}

// Short-lived in-memory store for pending write actions awaiting user approval
const pendingActions = new Map();

function getAiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is missing in backend/.env. Add a free Gemini API key from aistudio.google.com.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

const TOOL_DECLARATIONS = [
  {
    name: 'get_inventory_summary',
    description:
      'Get live inventory totals (total products, total units, estimated INR stock value) and the list of low-stock products (10 units or fewer).',
    parameters: { type: Type.OBJECT, properties: {} },
  },
  {
    name: 'search_products',
    description:
      'Search products in the catalog by product name or SKU code, or list all products if search is omitted.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        search: {
          type: Type.STRING,
          description: 'Optional product name or SKU search term.',
        },
      },
    },
  },
  {
    name: 'get_vendors',
    description:
      'List or search suppliers/vendors (shop name, vendor name, phone number, address, category).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        search: {
          type: Type.STRING,
          description: 'Optional vendor, shop, category, or city search term.',
        },
      },
    },
  },
  {
    name: 'get_invoices',
    description:
      'Fetch customer invoices summary (total billed, paid, pending) and recent invoice records.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: {
          type: Type.STRING,
          description: 'Optional filter: PAID or PENDING.',
        },
      },
    },
  },
  {
    name: 'adjust_stock',
    description:
      'Propose a stock adjustment (ADD or REDUCE) for a product. This prepares a confirmation preview for the user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productQuery: {
          type: Type.STRING,
          description: 'Product ID, SKU, or product name to adjust.',
        },
        type: {
          type: Type.STRING,
          description: 'ADD or REDUCE',
        },
        quantity: {
          type: Type.NUMBER,
          description: 'Positive whole number of units to add or reduce.',
        },
        reason: {
          type: Type.STRING,
          description: 'Reason for the stock adjustment.',
        },
      },
      required: ['productQuery', 'type', 'quantity'],
    },
  },
  {
    name: 'create_invoice',
    description:
      'Propose creating a new customer invoice with line items and deducting stock. Prepares a confirmation preview for the user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerName: { type: Type.STRING, description: 'Customer full name.' },
        customerPhone: { type: Type.STRING, description: 'Customer phone number.' },
        customerAddress: { type: Type.STRING, description: 'Billing address.' },
        gstRate: { type: Type.NUMBER, description: 'GST percentage (default 18).' },
        status: { type: Type.STRING, description: 'PAID or PENDING (default PAID).' },
        items: {
          type: Type.ARRAY,
          description: 'Products and quantities to bill.',
          items: {
            type: Type.OBJECT,
            properties: {
              productQuery: {
                type: Type.STRING,
                description: 'Product ID, SKU, or name.',
              },
              quantity: { type: Type.NUMBER, description: 'Quantity to bill.' },
            },
            required: ['productQuery', 'quantity'],
          },
        },
      },
      required: ['customerName', 'items'],
    },
  },
];

async function findProduct(query) {
  const q = String(query || '').trim();
  const { data, error } = await supabase
    .from('products')
    .select('*, categories(name)');
  if (error) throw error;

  const products = (data || []).map(mapProductRow);
  const lower = q.toLowerCase();
  return (
    products.find((p) => p.id.toLowerCase() === lower) ||
    products.find((p) => p.sku.toLowerCase() === lower) ||
    products.find((p) => p.name.toLowerCase().includes(lower)) ||
    null
  );
}

async function runReadTool(name, args = {}) {
  if (name === 'get_inventory_summary') {
    const { data, error } = await supabase
      .from('products')
      .select('*, categories(name)');
    if (error) throw error;

    const products = (data || []).map(mapProductRow);
    const lowStock = products.filter((p) => p.quantity <= LOW_STOCK_THRESHOLD);
    const totalItems = products.reduce((s, p) => s + p.quantity, 0);
    const totalValue = products.reduce((s, p) => s + p.price * p.quantity, 0);
    return {
      totalProducts: products.length,
      totalItems,
      estimatedStockValueINR: Number(totalValue.toFixed(2)),
      lowStockCount: lowStock.length,
      lowStockProducts: lowStock.map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        categoryName: p.categoryName,
        quantity: p.quantity,
        price: p.price,
      })),
    };
  }

  if (name === 'search_products') {
    const search = String(args.search || '').trim();
    let query = supabase
      .from('products')
      .select('*, categories(name)')
      .order('updated_at', { ascending: false });
    if (search) {
      query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%`);
    }
    const { data, error } = await query.limit(15);
    if (error) throw error;
    return (data || []).map(mapProductRow);
  }

  if (name === 'get_vendors') {
    const search = String(args.search || '').trim();
    let query = supabase.from('vendors').select('*');
    if (search) {
      query = query.or(
        `shop_name.ilike.%${search}%,name.ilike.%${search}%,category.ilike.%${search}%,address.ilike.%${search}%`
      );
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((v) => ({
      id: v.id,
      shopName: v.shop_name || v.name,
      vendorName: v.name,
      contactNo: v.contact_no,
      address: v.address,
      category: v.category,
    }));
  }

  if (name === 'get_invoices') {
    const status = String(args.status || '').trim().toUpperCase();
    let query = supabase
      .from('invoices')
      .select('id, customer_name, customer_phone, total, status, created_at')
      .order('created_at', { ascending: false })
      .limit(15);
    if (status === 'PAID' || status === 'PENDING') {
      query = query.eq('status', status);
    }
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  throw new Error(`Unknown tool: ${name}`);
}

async function prepareWriteAction(name, args = {}) {
  if (name === 'adjust_stock') {
    const prod = await findProduct(args.productQuery);
    if (!prod) {
      return { error: `No product matched "${args.productQuery}".` };
    }

    const type = String(args.type || '').toUpperCase();
    const qty = Math.floor(Number(args.quantity));
    if (type !== 'ADD' && type !== 'REDUCE') {
      return { error: 'Adjustment type must be ADD or REDUCE.' };
    }
    if (Number.isNaN(qty) || qty <= 0) {
      return { error: 'Quantity must be a positive whole number.' };
    }

    const newStock = type === 'ADD' ? prod.quantity + qty : prod.quantity - qty;
    if (newStock < 0) {
      return {
        error: `Cannot reduce ${qty} units from ${prod.name}. Only ${prod.quantity} units available.`,
      };
    }

    const actionId = `ACT-${Date.now()}`;
    const action = {
      id: actionId,
      tool: 'adjust_stock',
      title: type === 'ADD' ? 'Restock Inventory' : 'Reduce Inventory',
      lines: [
        `${prod.name} (${prod.sku}): ${type === 'ADD' ? '+' : '-'}${qty} units (${prod.quantity} → ${newStock})`,
      ],
      reason: String(args.reason || 'AI-assisted stock adjustment').trim(),
      payload: {
        productId: prod.id,
        type,
        quantity: qty,
        reason: String(args.reason || 'AI-assisted stock adjustment').trim(),
      },
      createdAt: Date.now(),
    };
    pendingActions.set(actionId, action);
    return { pendingAction: action };
  }

  if (name === 'create_invoice') {
    const customerName = String(args.customerName || '').trim();
    if (!customerName) {
      return { error: 'Customer name is required.' };
    }
    const rawItems = Array.isArray(args.items) ? args.items : [];
    if (rawItems.length === 0) {
      return { error: 'At least one product item is required.' };
    }

    const resolvedItems = [];
    let subtotal = 0;
    for (const item of rawItems) {
      const prod = await findProduct(item.productQuery);
      if (!prod) {
        return { error: `No product matched "${item.productQuery}".` };
      }
      const qty = Math.floor(Number(item.quantity));
      if (Number.isNaN(qty) || qty <= 0) {
        return { error: `Invalid quantity for ${prod.name}.` };
      }
      if (prod.quantity < qty) {
        return {
          error: `Insufficient stock for ${prod.name}. Available: ${prod.quantity}.`,
        };
      }
      const lineTotal = Number((prod.price * qty).toFixed(2));
      subtotal += lineTotal;
      resolvedItems.push({
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        quantity: qty,
        unitPrice: prod.price,
        lineTotal,
      });
    }

    const gstRate = args.gstRate !== undefined ? Math.max(0, Number(args.gstRate) || 0) : 18;
    const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
    const total = Number((subtotal + gstAmount).toFixed(2));
    const status = String(args.status || 'PAID').toUpperCase() === 'PENDING' ? 'PENDING' : 'PAID';

    const actionId = `ACT-${Date.now()}`;
    const action = {
      id: actionId,
      tool: 'create_invoice',
      title: `Create Invoice for ${customerName}`,
      lines: [
        ...resolvedItems.map(
          (it) => `${it.quantity} × ${it.productName} (₹${it.unitPrice}) = ₹${it.lineTotal}`
        ),
        `Subtotal: ₹${subtotal.toFixed(2)} · GST (${gstRate}%): ₹${gstAmount.toFixed(2)} · Grand Total: ₹${total.toFixed(2)}`,
      ],
      reason: 'Deducts billed quantities from Supabase inventory',
      payload: {
        customerName,
        customerPhone: String(args.customerPhone || '').trim(),
        customerAddress: String(args.customerAddress || '').trim(),
        gstRate,
        status,
        items: resolvedItems,
        subtotal,
        gstAmount,
        total,
      },
      createdAt: Date.now(),
    };
    pendingActions.set(actionId, action);
    return { pendingAction: action };
  }

  return { error: `Unsupported write tool: ${name}` };
}

async function runAgentChat(message, history = []) {
  const ai = getAiClient();

  const systemInstruction =
    'You are Stock Pilot AI, an operations assistant for an Indian retail & warehouse inventory system (prices in INR ₹). ' +
    'Always use the provided tools to read live Supabase data—never guess product counts, SKUs, or prices. ' +
    'Keep answers concise, practical, and clearly formatted.';

  const contents = [];
  for (const turn of history.slice(-6)) {
    if (turn.role === 'user' || turn.role === 'model') {
      contents.push({ role: turn.role, parts: [{ text: String(turn.text || '') }] });
    }
  }
  contents.push({ role: 'user', parts: [{ text: String(message || '') }] });

  let pendingAction = null;

  for (let step = 0; step < 5; step++) {
    const response = await generateWithFallback(ai, {
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
      },
    });

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      return {
        reply: response.text || 'Done.',
        pendingAction,
      };
    }

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const toolResponses = [];
    for (const call of calls) {
      if (call.name === 'adjust_stock' || call.name === 'create_invoice') {
        const result = await prepareWriteAction(call.name, call.args);
        if (result.pendingAction) {
          pendingAction = result.pendingAction;
          toolResponses.push({
            functionResponse: {
              name: call.name,
              response: {
                status: 'PENDING_USER_CONFIRMATION',
                preview: result.pendingAction.lines,
              },
            },
          });
        } else {
          toolResponses.push({
            functionResponse: {
              name: call.name,
              response: { error: result.error },
            },
          });
        }
      } else {
        try {
          const data = await runReadTool(call.name, call.args);
          toolResponses.push({
            functionResponse: { name: call.name, response: { data } },
          });
        } catch (err) {
          toolResponses.push({
            functionResponse: { name: call.name, response: { error: err.message } },
          });
        }
      }
    }

    contents.push({ role: 'user', parts: toolResponses });
  }

  return {
    reply: 'Please review the action preview below.',
    pendingAction,
  };
}

async function confirmPendingAction(actionId) {
  const action = pendingActions.get(actionId);
  if (!action) {
    throw new Error('This action preview has expired or was already processed.');
  }

  if (action.tool === 'adjust_stock') {
    const { productId, type, quantity, reason } = action.payload;
    const movementId = await generateNextId('stock_movements', 'MOV', 9001);
    const { data, error } = await supabase.rpc('adjust_inventory_stock', {
      p_product_id: productId,
      p_type: type,
      p_quantity: quantity,
      p_reason: reason,
      p_movement_id: movementId,
    });
    if (error) throw error;
    pendingActions.delete(actionId);
    return {
      message: `Applied stock adjustment (${action.lines[0]}).`,
      result: data,
    };
  }

  if (action.tool === 'create_invoice') {
    const {
      customerName,
      customerPhone,
      customerAddress,
      gstRate,
      status,
      items,
      subtotal,
      gstAmount,
      total,
    } = action.payload;

    const invoiceId = await generateNextId('invoices', 'INV', 1001);
    const { data: inv, error: invErr } = await supabase
      .from('invoices')
      .insert({
        id: invoiceId,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        subtotal,
        gst_rate: gstRate,
        gst_amount: gstAmount,
        total,
        status,
      })
      .select('*')
      .single();
    if (invErr) throw invErr;

    const { error: itemsErr } = await supabase.from('invoice_items').insert(
      items.map((it) => ({
        invoice_id: invoiceId,
        product_id: it.productId,
        product_name: it.productName,
        sku: it.sku,
        quantity: it.quantity,
        unit_price: it.unitPrice,
        line_total: it.lineTotal,
      }))
    );
    if (itemsErr) throw itemsErr;

    for (const it of items) {
      const movementId = await generateNextId('stock_movements', 'MOV', 9001);
      const { error: rpcErr } = await supabase.rpc('adjust_inventory_stock', {
        p_product_id: it.productId,
        p_type: 'REDUCE',
        p_quantity: it.quantity,
        p_reason: `Sales Invoice ${invoiceId} (AI-assisted)`,
        p_movement_id: movementId,
      });
      if (rpcErr) throw rpcErr;
    }

    pendingActions.delete(actionId);
    return {
      message: `Created invoice ${invoiceId} for ${customerName} (₹${total.toFixed(2)}) and updated stock.`,
      result: inv,
    };
  }

  throw new Error('Unknown action type.');
}

async function transcribeAudio(buffer, mimeType = 'audio/webm') {
  const ai = getAiClient();
  const base64Audio = buffer.toString('base64');

  const response = await generateWithFallback(ai, {
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
          {
            text: 'Transcribe this spoken inventory management command accurately into plain English text. Return only the transcribed words, nothing else.',
          },
        ],
      },
    ],
  });

  return (response.text || '').trim();
}

module.exports = {
  runAgentChat,
  confirmPendingAction,
  transcribeAudio,
};
