-- Vendors / Suppliers table
CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  shop_name TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  contact_no TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migrations if vendors table already exists
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS shop_name TEXT NOT NULL DEFAULT '';
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Seed / Update Indian Suppliers & Distributors with Shop Name, Vendor Name & Coordinates
INSERT INTO vendors (id, shop_name, name, contact_no, address, category, image, latitude, longitude, status, created_at) VALUES
  ('VND-101', 'Shree Ganesh Electronics Distributors', 'Ramesh Kulkarni', '+91 98204 51230', 'Shop 14, Lamington Road, Grant Road East, Mumbai 400007', 'Electronics & Accessories', 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=200&q=80', 18.9612, 72.8161, 'ACTIVE', '2026-11-01T10:00:00.000Z'),
  ('VND-102', 'Mahalaxmi FMCG & Kirana Wholesale', 'Suresh Agarwal', '+91 98112 78490', 'Plot 42, APMC Market Yard, Vashi, Navi Mumbai 400703', 'Groceries & Staples', 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=200&q=80', 19.0760, 73.0080, 'ACTIVE', '2026-11-05T11:30:00.000Z'),
  ('VND-103', 'Apex Home Appliances Agency', 'Vikram Nair', '+91 97401 33912', '28, Crawford Market, Fort, Mumbai 400001', 'Home & Kitchen', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=200&q=80', 18.9475, 72.8342, 'ACTIVE', '2026-11-10T09:15:00.000Z'),
  ('VND-104', 'Navneet Paper & Stationery House', 'Prakash Joshi', '+91 98250 64118', '112, Sadashiv Peth, Pune 411030', 'Stationery & Office', 'https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=200&q=80', 18.5089, 73.8459, 'ACTIVE', '2026-11-15T14:20:00.000Z'),
  ('VND-105', 'Kaveri Personal Care Agencies', 'Meenakshi Iyer', '+91 98400 88219', '9, Dadar West Market, Mumbai 400028', 'Personal Care', 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=200&q=80', 19.0178, 72.8428, 'ACTIVE', '2026-11-20T16:00:00.000Z')
ON CONFLICT (id) DO UPDATE SET
  shop_name = EXCLUDED.shop_name,
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude;
