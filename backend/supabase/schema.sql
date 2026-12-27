-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sku TEXT NOT NULL,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  image TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce case-insensitive SKU uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_sku_upper ON products (UPPER(sku));

-- Stock movements audit log
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('ADD', 'REDUCE')),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  previous_stock INTEGER NOT NULL,
  new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
  reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Atomic stock adjustment function (prevents race conditions & negative stock)
CREATE OR REPLACE FUNCTION adjust_inventory_stock(
  p_product_id TEXT,
  p_type TEXT,
  p_quantity INTEGER,
  p_reason TEXT,
  p_movement_id TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
AS $$
DECLARE
  v_product RECORD;
  v_category_name TEXT;
  v_new_stock INTEGER;
  v_now TIMESTAMPTZ := NOW();
  v_reason TEXT;
BEGIN
  IF p_type NOT IN ('ADD', 'REDUCE') THEN
    RAISE EXCEPTION 'Adjustment type must be ADD or REDUCE';
  END IF;

  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be a positive whole number';
  END IF;

  SELECT * INTO v_product
  FROM products
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  IF p_type = 'ADD' THEN
    v_new_stock := v_product.quantity + p_quantity;
  ELSE
    v_new_stock := v_product.quantity - p_quantity;
  END IF;

  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Insufficient stock. Available quantity is %', v_product.quantity;
  END IF;

  UPDATE products
  SET quantity = v_new_stock,
      updated_at = v_now
  WHERE id = p_product_id;

  SELECT name INTO v_category_name
  FROM categories
  WHERE id = v_product.category_id;

  v_reason := COALESCE(NULLIF(TRIM(p_reason), ''),
    CASE WHEN p_type = 'ADD' THEN 'Manual stock addition' ELSE 'Manual stock reduction' END
  );

  INSERT INTO stock_movements (
    id, product_id, product_name, sku, type, quantity, previous_stock, new_stock, reason, created_at
  ) VALUES (
    p_movement_id, v_product.id, v_product.name, v_product.sku, p_type, p_quantity, v_product.quantity, v_new_stock, v_reason, v_now
  );

  RETURN jsonb_build_object(
    'product', jsonb_build_object(
      'id', v_product.id,
      'name', v_product.name,
      'sku', v_product.sku,
      'categoryId', v_product.category_id,
      'categoryName', COALESCE(v_category_name, ''),
      'description', v_product.description,
      'price', v_product.price,
      'quantity', v_new_stock,
      'image', v_product.image,
      'status', v_product.status,
      'createdAt', v_product.created_at,
      'updatedAt', v_now
    ),
    'movement', jsonb_build_object(
      'id', p_movement_id,
      'productId', v_product.id,
      'productName', v_product.name,
      'sku', v_product.sku,
      'type', p_type,
      'quantity', p_quantity,
      'previousStock', v_product.quantity,
      'newStock', v_new_stock,
      'reason', v_reason,
      'createdAt', v_now
    )
  );
END;
$$;
