-- Seed Categories
INSERT INTO categories (id, name, description, status, created_at) VALUES
  ('cat-101', 'Electronics & Accessories', 'Power banks, earphones, chargers, and mobile accessories', 'ACTIVE', '2026-10-12T09:15:00.000Z'),
  ('cat-102', 'Groceries & Staples', 'Atta, tea, rice, pulses, and daily kitchen essentials', 'ACTIVE', '2026-10-14T11:30:00.000Z'),
  ('cat-103', 'Home & Kitchen', 'Pressure cookers, mixer grinders, and kitchen appliances', 'ACTIVE', '2026-10-18T14:20:00.000Z'),
  ('cat-104', 'Stationery & Office', 'Notebooks, copier paper, pens, and office supplies', 'ACTIVE', '2026-11-02T08:45:00.000Z'),
  ('cat-105', 'Personal Care', 'Soaps, hair oil, toothpaste, and daily hygiene products', 'INACTIVE', '2026-11-08T16:10:00.000Z')
ON CONFLICT (id) DO NOTHING;

-- Seed Products (Indian Retail Catalog in INR)
INSERT INTO products (id, name, sku, category_id, description, price, quantity, image, status, created_at, updated_at) VALUES
  ('PRD-1001', 'boAt Rockerz 255 Pro+ Neckband', 'ELEC-1021', 'cat-101', 'Wireless Bluetooth neckband with ASAP charge, IPX7 water resistance, and 40-hour playback.', 1299.00, 23, 'https://www.boat-lifestyle.com/cdn/shop/files/R255Pro_-FI_Black01.png?v=1713177293', 'ACTIVE', '2026-11-10T10:00:00.000Z', '2026-12-01T14:15:00.000Z'),
  ('PRD-1002', 'Mi 20000mAh Power Bank 3i', 'ELEC-1045', 'cat-101', 'Triple output 18W fast charging lithium polymer power bank with dual USB-A and Type-C input.', 1999.00, 7, 'https://rukminim2.flixcart.com/image/300/300/xif0q/power-bank/r/f/5/power-bank-20000-plm18zm-mi-enriched-transparent-original-imafvtc7x9zgrzbz.png', 'ACTIVE', '2026-11-12T09:30:00.000Z', '2026-12-05T11:20:00.000Z'),
  ('PRD-1003', 'Aashirvaad Shudh Chakki Atta (10 kg)', 'GROC-2010', 'cat-102', '100% whole wheat chakki-ground atta, 10 kg retail pack.', 465.00, 42, 'https://m.media-amazon.com/images/I/91Lj2AJXfOL.jpg', 'ACTIVE', '2026-11-15T13:10:00.000Z', '2026-12-08T09:05:00.000Z'),
  ('PRD-1004', 'Tata Tea Gold Leaf (500 g)', 'GROC-2034', 'cat-102', 'Assam CTC tea blended with 15% gently rolled long leaves, 500 g pouch.', 295.00, 8, 'https://m.media-amazon.com/images/I/517iuFl4BPL.jpg', 'ACTIVE', '2026-11-20T15:40:00.000Z', '2026-12-10T16:45:00.000Z'),
  ('PRD-1005', 'Prestige Svachh Pressure Cooker (5L)', 'HOME-3012', 'cat-103', '5-litre hard anodised aluminium pressure cooker with spillage-control lid, induction compatible.', 2350.00, 14, 'https://m.media-amazon.com/images/I/71lX5BofA0L.jpg', 'ACTIVE', '2026-11-25T11:00:00.000Z', '2026-12-11T10:30:00.000Z'),
  ('PRD-1006', 'Bajaj GX-1 Mixer Grinder 500W', 'HOME-3055', 'cat-103', '500W copper motor mixer grinder with 3 stainless steel jars for wet and dry grinding.', 2199.00, 5, 'https://www.indianonshop.com/wp-content/uploads/2020/10/GX-1-MIXER-1.jpg', 'ACTIVE', '2026-12-01T08:25:00.000Z', '2026-12-12T12:00:00.000Z'),
  ('PRD-1007', 'Classmate A4 Long Notebook (Pack of 6)', 'STAT-4018', 'cat-104', 'Single-line ruled 172-page A4 notebooks, pack of 6.', 330.00, 65, 'https://m.media-amazon.com/images/I/51h0LwphEjL.jpg', 'ACTIVE', '2026-12-03T14:50:00.000Z', '2026-12-14T17:10:00.000Z'),
  ('PRD-1008', 'JK Copier A4 Paper Ream (500 Sheets)', 'STAT-4040', 'cat-104', '75 GSM multipurpose white A4 printing paper, 500 sheets per ream.', 285.00, 0, 'https://m.media-amazon.com/images/I/71kmALRtskL.jpg', 'INACTIVE', '2026-12-05T10:15:00.000Z', '2026-12-15T12:30:00.000Z')
ON CONFLICT (id) DO NOTHING;

-- Seed Initial Stock Movements
INSERT INTO stock_movements (id, product_id, product_name, sku, type, quantity, previous_stock, new_stock, reason, created_at) VALUES
  ('MOV-9001', 'PRD-1001', 'boAt Rockerz 255 Pro+ Neckband', 'ELEC-1021', 'ADD', 15, 9, 24, 'Restock from Distributor #IN-412', '2026-12-01T14:15:00.000Z'),
  ('MOV-9002', 'PRD-1002', 'Mi 20000mAh Power Bank 3i', 'ELEC-1045', 'REDUCE', 5, 12, 7, 'Retail counter dispatch', '2026-12-05T11:20:00.000Z'),
  ('MOV-9003', 'PRD-1004', 'Tata Tea Gold Leaf (500 g)', 'GROC-2034', 'REDUCE', 12, 20, 8, 'Kirana wholesale order #88', '2026-12-10T16:45:00.000Z'),
  ('MOV-9004', 'PRD-1006', 'Bajaj GX-1 Mixer Grinder 500W', 'HOME-3055', 'REDUCE', 3, 8, 5, 'Store pickup orders', '2026-12-12T12:00:00.000Z')
ON CONFLICT (id) DO NOTHING;
