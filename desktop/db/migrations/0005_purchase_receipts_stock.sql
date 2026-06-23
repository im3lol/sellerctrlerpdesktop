CREATE TABLE desktop_purchase_receipts (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  purchase_order_id TEXT NOT NULL REFERENCES desktop_purchase_orders(id) ON DELETE RESTRICT,
  supplier_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  receipt_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  notes TEXT,
  total_quantity INTEGER NOT NULL DEFAULT 0,
  total_value INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_purchase_receipts_org_number_idx ON desktop_purchase_receipts(organization_id, number);
CREATE INDEX desktop_purchase_receipts_order_idx ON desktop_purchase_receipts(purchase_order_id);

CREATE TABLE desktop_purchase_receipt_lines (
  id TEXT PRIMARY KEY NOT NULL,
  purchase_receipt_id TEXT NOT NULL REFERENCES desktop_purchase_receipts(id) ON DELETE CASCADE,
  purchase_order_line_id TEXT NOT NULL REFERENCES desktop_purchase_order_lines(id) ON DELETE RESTRICT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  item_code TEXT NOT NULL,
  external_codes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(external_codes)),
  ordered_quantity INTEGER NOT NULL,
  previously_received_quantity INTEGER NOT NULL DEFAULT 0,
  received_quantity INTEGER NOT NULL CHECK (received_quantity > 0),
  available_quantity INTEGER NOT NULL DEFAULT 0,
  unit_cost INTEGER NOT NULL DEFAULT 0,
  line_value INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_purchase_receipt_lines_receipt_idx ON desktop_purchase_receipt_lines(purchase_receipt_id);
CREATE INDEX desktop_purchase_receipt_lines_order_line_idx ON desktop_purchase_receipt_lines(purchase_order_line_id);

CREATE TABLE desktop_stock_movements (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  direction TEXT NOT NULL CHECK (direction IN ('IN', 'OUT')),
  quantity INTEGER NOT NULL,
  unit_cost INTEGER NOT NULL DEFAULT 0,
  value_change INTEGER NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  source_number TEXT NOT NULL,
  source_line_id TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_stock_movements_item_idx ON desktop_stock_movements(organization_id, item_id, created_at);
CREATE INDEX desktop_stock_movements_source_idx ON desktop_stock_movements(source_type, source_id);
