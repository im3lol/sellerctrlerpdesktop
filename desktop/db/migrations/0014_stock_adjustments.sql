CREATE TABLE desktop_stock_adjustments (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  adjustment_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  reason TEXT NOT NULL,
  notes TEXT,
  total_value INTEGER NOT NULL DEFAULT 0,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_stock_adjustments_org_number_idx ON desktop_stock_adjustments(organization_id, number);

CREATE TABLE desktop_stock_adjustment_lines (
  id TEXT PRIMARY KEY NOT NULL,
  stock_adjustment_id TEXT NOT NULL REFERENCES desktop_stock_adjustments(id) ON DELETE CASCADE,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  warehouse_id TEXT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
  item_code TEXT NOT NULL,
  external_codes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(external_codes)),
  mode TEXT NOT NULL DEFAULT 'delta' CHECK (mode IN ('set', 'delta')),
  entered_value INTEGER NOT NULL,
  available_quantity INTEGER NOT NULL DEFAULT 0,
  delta_quantity INTEGER NOT NULL DEFAULT 0,
  unit_cost INTEGER NOT NULL DEFAULT 0,
  line_value INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_stock_adjustment_lines_adjustment_idx ON desktop_stock_adjustment_lines(stock_adjustment_id);
CREATE INDEX desktop_stock_adjustment_lines_item_idx ON desktop_stock_adjustment_lines(organization_id, item_id);
