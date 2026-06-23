CREATE TABLE business_partners (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('SUPPLIER', 'CUSTOMER')),
  code TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT,
  phone TEXT,
  email TEXT,
  tax_number TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX business_partners_org_code_idx ON business_partners(organization_id, code);
CREATE INDEX business_partners_org_type_idx ON business_partners(organization_id, type);

CREATE TABLE desktop_purchase_orders (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  supplier_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  notes TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0,
  shipping_total INTEGER NOT NULL DEFAULT 0,
  discount_total INTEGER NOT NULL DEFAULT 0,
  tax_total INTEGER NOT NULL DEFAULT 0,
  grand_total INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_purchase_orders_org_number_idx ON desktop_purchase_orders(organization_id, number);
CREATE INDEX desktop_purchase_orders_supplier_idx ON desktop_purchase_orders(supplier_id);

CREATE TABLE desktop_purchase_order_lines (
  id TEXT PRIMARY KEY NOT NULL,
  purchase_order_id TEXT NOT NULL REFERENCES desktop_purchase_orders(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  item_code TEXT NOT NULL,
  external_codes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(external_codes)),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  available_quantity INTEGER NOT NULL DEFAULT 0,
  last_purchase_price INTEGER NOT NULL DEFAULT 0,
  unit_price INTEGER NOT NULL DEFAULT 0,
  shipping_per_unit INTEGER NOT NULL DEFAULT 0,
  discount_per_unit INTEGER NOT NULL DEFAULT 0,
  tax_amount INTEGER NOT NULL DEFAULT 0,
  line_total INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_purchase_order_lines_order_idx ON desktop_purchase_order_lines(purchase_order_id);

CREATE TABLE desktop_sales_orders (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  customer_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  order_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  notes TEXT,
  subtotal INTEGER NOT NULL DEFAULT 0,
  discount_total INTEGER NOT NULL DEFAULT 0,
  tax_total INTEGER NOT NULL DEFAULT 0,
  grand_total INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_sales_orders_org_number_idx ON desktop_sales_orders(organization_id, number);
CREATE INDEX desktop_sales_orders_customer_idx ON desktop_sales_orders(customer_id);

CREATE TABLE desktop_sales_order_lines (
  id TEXT PRIMARY KEY NOT NULL,
  sales_order_id TEXT NOT NULL REFERENCES desktop_sales_orders(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  item_code TEXT NOT NULL,
  external_codes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(external_codes)),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  available_quantity INTEGER NOT NULL DEFAULT 0,
  last_sales_price INTEGER NOT NULL DEFAULT 0,
  unit_price INTEGER NOT NULL DEFAULT 0,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  tax_amount INTEGER NOT NULL DEFAULT 0,
  line_total INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_sales_order_lines_order_idx ON desktop_sales_order_lines(sales_order_id);
