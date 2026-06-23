CREATE TABLE desktop_purchase_invoices (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  purchase_receipt_id TEXT NOT NULL REFERENCES desktop_purchase_receipts(id) ON DELETE RESTRICT,
  purchase_order_id TEXT NOT NULL REFERENCES desktop_purchase_orders(id) ON DELETE RESTRICT,
  supplier_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  invoice_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  payment_status TEXT NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIAL', 'PAID')),
  supplier_invoice_number TEXT,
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
CREATE UNIQUE INDEX desktop_purchase_invoices_org_number_idx ON desktop_purchase_invoices(organization_id, number);
CREATE INDEX desktop_purchase_invoices_receipt_idx ON desktop_purchase_invoices(purchase_receipt_id);

CREATE TABLE desktop_purchase_invoice_lines (
  id TEXT PRIMARY KEY NOT NULL,
  purchase_invoice_id TEXT NOT NULL REFERENCES desktop_purchase_invoices(id) ON DELETE CASCADE,
  purchase_receipt_line_id TEXT NOT NULL REFERENCES desktop_purchase_receipt_lines(id) ON DELETE RESTRICT,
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
CREATE INDEX desktop_purchase_invoice_lines_invoice_idx ON desktop_purchase_invoice_lines(purchase_invoice_id);
CREATE INDEX desktop_purchase_invoice_lines_receipt_line_idx ON desktop_purchase_invoice_lines(purchase_receipt_line_id);
