const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');

const productsRouter = require('./routes/products');
const categoriesRouter = require('./routes/categories');
const inventoryRouter = require('./routes/inventory');
const vendorsRouter = require('./routes/vendors');
const invoicesRouter = require('./routes/invoices');
const agentRouter = require('./routes/agent');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '25mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: 'supabase',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/products', productsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/vendors', vendorsRouter);
app.use('/api/invoices', invoicesRouter);
app.use('/api/agent', agentRouter);

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Inventory Backend (Supabase) running at http://0.0.0.0:${PORT}`);
  });
}

module.exports = app;
