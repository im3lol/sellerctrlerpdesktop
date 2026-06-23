CREATE TABLE desktop_sales_deliveries (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  sales_order_id TEXT NOT NULL REFERENCES desktop_sales_orders(id) ON DELETE RESTRICT,
  customer_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  delivery_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  notes TEXT,
  total_quantity INTEGER NOT NULL DEFAULT 0,
  total_value INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_sales_deliveries_org_number_idx ON desktop_sales_deliveries(organization_id, number);
CREATE INDEX desktop_sales_deliveries_order_idx ON desktop_sales_deliveries(sales_order_id);

CREATE TABLE desktop_sales_delivery_lines (
  id TEXT PRIMARY KEY NOT NULL,
  sales_delivery_id TEXT NOT NULL REFERENCES desktop_sales_deliveries(id) ON DELETE CASCADE,
  sales_order_line_id TEXT NOT NULL REFERENCES desktop_sales_order_lines(id) ON DELETE RESTRICT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  item_code TEXT NOT NULL,
  external_codes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(external_codes)),
  ordered_quantity INTEGER NOT NULL,
  previously_delivered_quantity INTEGER NOT NULL DEFAULT 0,
  delivered_quantity INTEGER NOT NULL CHECK (delivered_quantity > 0),
  available_quantity INTEGER NOT NULL DEFAULT 0,
  unit_cost INTEGER NOT NULL DEFAULT 0,
  value_change INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_sales_delivery_lines_delivery_idx ON desktop_sales_delivery_lines(sales_delivery_id);
CREATE INDEX desktop_sales_delivery_lines_order_line_idx ON desktop_sales_delivery_lines(sales_order_line_id);
