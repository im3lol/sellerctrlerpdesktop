CREATE TABLE desktop_sales_invoices (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  sales_delivery_id TEXT NOT NULL REFERENCES desktop_sales_deliveries(id) ON DELETE RESTRICT,
  sales_order_id TEXT NOT NULL REFERENCES desktop_sales_orders(id) ON DELETE RESTRICT,
  customer_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  invoice_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  payment_status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIAL', 'PAID')),
  customer_invoice_reference TEXT,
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
CREATE UNIQUE INDEX desktop_sales_invoices_org_number_idx ON desktop_sales_invoices(organization_id, number);
CREATE INDEX desktop_sales_invoices_delivery_idx ON desktop_sales_invoices(sales_delivery_id);

CREATE TABLE desktop_sales_invoice_lines (
  id TEXT PRIMARY KEY NOT NULL,
  sales_invoice_id TEXT NOT NULL REFERENCES desktop_sales_invoices(id) ON DELETE CASCADE,
  sales_delivery_line_id TEXT NOT NULL REFERENCES desktop_sales_delivery_lines(id) ON DELETE RESTRICT,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
  item_code TEXT NOT NULL,
  external_codes TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(external_codes)),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price INTEGER NOT NULL DEFAULT 0,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  tax_amount INTEGER NOT NULL DEFAULT 0,
  line_total INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE INDEX desktop_sales_invoice_lines_invoice_idx ON desktop_sales_invoice_lines(sales_invoice_id);
CREATE INDEX desktop_sales_invoice_lines_delivery_line_idx ON desktop_sales_invoice_lines(sales_delivery_line_id);
