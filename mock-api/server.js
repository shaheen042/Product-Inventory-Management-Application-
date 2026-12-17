const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');
const LOW_STOCK_THRESHOLD = 10;

app.use(cors());
app.use(express.json({ limit: '25mb' }));

function readDb() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function writeDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function nextId(prefix, items, startNum = 1001) {
  let max = startNum - 1;
  for (const item of items) {
    const parts = String(item.id).split('-');
    const n = parseInt(parts[parts.length - 1], 10);
    if (!Number.isNaN(n) && n > max) {
      max = n;
    }
  }
  return `${prefix}-${max + 1}`;
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// --- Products ---

app.get('/api/products', (req, res) => {
  const db = readDb();
  const { search = '', categoryId = '' } = req.query;
  const term = String(search).trim().toLowerCase();

  let list = db.products;
  if (term) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term)
    );
  }
  if (categoryId) {
    list = list.filter((p) => p.categoryId === categoryId);
  }

  const sorted = [...list].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );
  res.json(sorted);
});

app.get('/api/products/:id', (req, res) => {
  const db = readDb();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(product);
});

app.post('/api/products', (req, res) => {
  const db = readDb();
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
  if (db.products.some((p) => p.sku.toUpperCase() === trimmedSku)) {
    return res.status(409).json({ message: 'A product with this SKU already exists' });
  }
  if (Number.isNaN(numPrice) || numPrice <= 0) {
    return res.status(400).json({ message: 'Price must be greater than zero' });
  }
  if (Number.isNaN(numQty) || numQty < 0) {
    return res.status(400).json({ message: 'Quantity cannot be negative' });
  }

  const category = db.categories.find((c) => c.id === categoryId);
  if (!category) {
    return res.status(400).json({ message: 'Please select a valid category' });
  }

  const now = new Date().toISOString();
  const newProduct = {
    id: nextId('PRD', db.products, 1001),
    name: trimmedName,
    sku: trimmedSku,
    categoryId: category.id,
    categoryName: category.name,
    description: String(description).trim(),
    price: numPrice,
    quantity: Math.floor(numQty),
    image: String(image).trim(),
    status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  };

  db.products.push(newProduct);
  writeDb(db);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', (req, res) => {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const existing = db.products[idx];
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
  if (
    db.products.some(
      (p) => p.id !== existing.id && p.sku.toUpperCase() === trimmedSku
    )
  ) {
    return res.status(409).json({ message: 'A product with this SKU already exists' });
  }
  if (Number.isNaN(numPrice) || numPrice <= 0) {
    return res.status(400).json({ message: 'Price must be greater than zero' });
  }
  if (Number.isNaN(numQty) || numQty < 0) {
    return res.status(400).json({ message: 'Quantity cannot be negative' });
  }

  const targetCatId = categoryId || existing.categoryId;
  const category = db.categories.find((c) => c.id === targetCatId);
  if (!category) {
    return res.status(400).json({ message: 'Please select a valid category' });
  }

  const updated = {
    ...existing,
    name: trimmedName,
    sku: trimmedSku,
    categoryId: category.id,
    categoryName: category.name,
    description: String(description).trim(),
    price: numPrice,
    quantity: Math.floor(numQty),
    image: String(image).trim(),
    status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    updatedAt: new Date().toISOString(),
  };

  db.products[idx] = updated;
  writeDb(db);
  res.json(updated);
});

app.delete('/api/products/:id', (req, res) => {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ message: 'Product not found' });
  }
  const [removed] = db.products.splice(idx, 1);
  writeDb(db);
  res.json({ message: 'Product deleted', id: removed.id });
});

// --- Categories ---

app.get('/api/categories', (req, res) => {
  const db = readDb();
  const term = String(req.query.search || '').trim().toLowerCase();
  let list = db.categories;
  if (term) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.description || '').toLowerCase().includes(term)
    );
  }
  res.json(list);
});

app.post('/api/categories', (req, res) => {
  const db = readDb();
  const { name, description = '', status = 'ACTIVE' } = req.body;
  const trimmedName = String(name || '').trim();

  if (!trimmedName) {
    return res.status(400).json({ message: 'Category name is required' });
  }
  if (
    db.categories.some(
      (c) => c.name.toLowerCase() === trimmedName.toLowerCase()
    )
  ) {
    return res.status(409).json({ message: 'Category name already exists' });
  }

  const newCat = {
    id: nextId('cat', db.categories, 101),
    name: trimmedName,
    description: String(description).trim(),
    status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
    createdAt: new Date().toISOString(),
  };

  db.categories.push(newCat);
  writeDb(db);
  res.status(201).json(newCat);
});

app.put('/api/categories/:id', (req, res) => {
  const db = readDb();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ message: 'Category not found' });
  }

  const existing = db.categories[idx];
  const {
    name = existing.name,
    description = existing.description,
    status = existing.status,
  } = req.body;

  const trimmedName = String(name).trim();
  if (!trimmedName) {
    return res.status(400).json({ message: 'Category name is required' });
  }
  if (
    db.categories.some(
      (c) =>
        c.id !== existing.id &&
        c.name.toLowerCase() === trimmedName.toLowerCase()
    )
  ) {
    return res.status(409).json({ message: 'Category name already exists' });
  }

  const updated = {
    ...existing,
    name: trimmedName,
    description: String(description).trim(),
    status: status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  };

  db.categories[idx] = updated;

  // Keep denormalized categoryName in sync on products
  db.products = db.products.map((p) =>
    p.categoryId === updated.id ? { ...p, categoryName: updated.name } : p
  );

  writeDb(db);
  res.json(updated);
});

app.delete('/api/categories/:id', (req, res) => {
  const db = readDb();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ message: 'Category not found' });
  }

  const inUse = db.products.some((p) => p.categoryId === req.params.id);
  if (inUse) {
    return res.status(409).json({
      message: 'Cannot delete a category that is assigned to existing products',
    });
  }

  const [removed] = db.categories.splice(idx, 1);
  writeDb(db);
  res.json({ message: 'Category deleted', id: removed.id });
});

// --- Inventory ---

app.get('/api/inventory', (req, res) => {
  const db = readDb();
  const lowStockProducts = db.products.filter(
    (p) => p.quantity <= LOW_STOCK_THRESHOLD
  );
  const totalItems = db.products.reduce((sum, p) => sum + p.quantity, 0);
  const totalValue = db.products.reduce(
    (sum, p) => sum + p.price * p.quantity,
    0
  );
  const activeCount = db.products.filter((p) => p.status === 'ACTIVE').length;

  const movements = [...db.movements].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  res.json({
    summary: {
      totalProducts: db.products.length,
      totalCategories: db.categories.length,
      totalItems,
      totalValue,
      activeCount,
      inactiveCount: db.products.length - activeCount,
      lowStockCount: lowStockProducts.length,
    },
    lowStockProducts,
    movements,
    products: db.products,
  });
});

app.post('/api/inventory/adjust', (req, res) => {
  const db = readDb();
  const { productId, type, quantity, reason = '' } = req.body;
  const amount = Number(quantity);

  if (!productId) {
    return res.status(400).json({ message: 'Product selection is required' });
  }
  if (type !== 'ADD' && type !== 'REDUCE') {
    return res.status(400).json({ message: 'Adjustment type must be ADD or REDUCE' });
  }
  if (Number.isNaN(amount) || amount <= 0 || !Number.isInteger(amount)) {
    return res.status(400).json({ message: 'Quantity must be a positive whole number' });
  }

  const idx = db.products.findIndex((p) => p.id === productId);
  if (idx === -1) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const product = db.products[idx];
  const previousStock = product.quantity;
  const newStock =
    type === 'ADD' ? previousStock + amount : previousStock - amount;

  if (newStock < 0) {
    return res.status(400).json({
      message: `Insufficient stock. Available quantity is ${previousStock}`,
    });
  }

  const now = new Date().toISOString();
  db.products[idx] = {
    ...product,
    quantity: newStock,
    updatedAt: now,
  };

  const movement = {
    id: nextId('MOV', db.movements, 9001),
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    type,
    quantity: amount,
    previousStock,
    newStock,
    reason: String(reason).trim() || (type === 'ADD' ? 'Manual stock addition' : 'Manual stock reduction'),
    createdAt: now,
  };

  db.movements.push(movement);
  writeDb(db);

  res.status(201).json({
    product: db.products[idx],
    movement,
  });
});

app.listen(PORT, () => {
  console.log(`Inventory API running at http://localhost:${PORT}`);
});
