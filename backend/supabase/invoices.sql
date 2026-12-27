-- Invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_address TEXT NOT NULL DEFAULT '',
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  gst_rate NUMERIC(5, 2) NOT NULL DEFAULT 18,
  gst_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total NUMERIC(12, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PAID', 'PENDING')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Invoice line items table
CREATE TABLE IF NOT EXISTS invoice_items (
  id BIGSERIAL PRIMARY KEY,
  invoice_id TEXT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0)
);

-- Sample Seed Invoices
INSERT INTO invoices (id, customer_name, customer_phone, customer_address, subtotal, gst_rate, gst_amount, total, status, created_at) VALUES
  ('INV-1001', 'Amit Verma', '+91 97654 22109', '18, MG Road, Camp, Pune 411001', 2644.00, 18.00, 475.92, 3119.92, 'PAID', '2026-12-24T11:20:00.000Z'),
  ('INV-1002', 'Priya Electronics', '+91 98114 77821', 'Shop 7, Nehru Place, New Delhi 110019', 7839.00, 18.00, 1411.02, 9250.02, 'PENDING', '2026-12-26T15:10:00.000Z'),
  ('INV-1003', 'Rajesh Sharma', '+91 98201 44510', 'Flat 402, Sai Krupa Residency, Andheri West, Mumbai 400053', 4948.00, 18.00, 890.64, 5838.64, 'PAID', '2026-12-27T10:30:00.000Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO invoice_items (invoice_id, product_id, product_name, sku, quantity, unit_price, line_total)
SELECT 'INV-1001', 'PRD-1001', 'boAt Rockerz 255 Pro+ Neckband', 'ELEC-1021', 2, 1299.00, 2598.00
WHERE NOT EXISTS (SELECT 1 FROM invoice_items WHERE invoice_id = 'INV-1001');

INSERT INTO invoice_items (invoice_id, product_id, product_name, sku, quantity, unit_price, line_total)
SELECT 'INV-1002', 'PRD-1002', 'Mi 20000mAh Power Bank 3i', 'ELEC-1045', 2, 1999.00, 3998.00
WHERE NOT EXISTS (SELECT 1 FROM invoice_items WHERE invoice_id = 'INV-1002' AND sku = 'ELEC-1045');

INSERT INTO invoice_items (invoice_id, product_id, product_name, sku, quantity, unit_price, line_total)
SELECT 'INV-1002', 'PRD-1012', 'Noise ColorFit Pulse 2 Max Smartwatch', 'ELEC-1088', 2, 1499.00, 2998.00
WHERE NOT EXISTS (SELECT 1 FROM invoice_items WHERE invoice_id = 'INV-1002' AND sku = 'ELEC-1088');

INSERT INTO invoice_items (invoice_id, product_id, product_name, sku, quantity, unit_price, line_total)
SELECT 'INV-1003', 'PRD-1001', 'boAt Rockerz 255 Pro+ Neckband', 'ELEC-1021', 2, 1299.00, 2598.00
WHERE NOT EXISTS (SELECT 1 FROM invoice_items WHERE invoice_id = 'INV-1003' AND sku = 'ELEC-1021');

INSERT INTO invoice_items (invoice_id, product_id, product_name, sku, quantity, unit_price, line_total)
SELECT 'INV-1003', 'PRD-1005', 'Prestige Svachh Pressure Cooker (5L)', 'HOME-3012', 1, 2350.00, 2350.00
WHERE NOT EXISTS (SELECT 1 FROM invoice_items WHERE invoice_id = 'INV-1003' AND sku = 'HOME-3012');
