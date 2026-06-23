CREATE TABLE desktop_customer_receipts (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  sales_invoice_id TEXT NOT NULL REFERENCES desktop_sales_invoices(id) ON DELETE RESTRICT,
  customer_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  receipt_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  method TEXT NOT NULL DEFAULT 'CASH' CHECK (method IN ('CASH', 'BANK', 'CARD', 'WALLET', 'OTHER')),
  reference TEXT,
  notes TEXT,
  invoice_total INTEGER NOT NULL DEFAULT 0,
  previously_received INTEGER NOT NULL DEFAULT 0,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_customer_receipts_org_number_idx ON desktop_customer_receipts(organization_id, number);
CREATE INDEX desktop_customer_receipts_invoice_idx ON desktop_customer_receipts(sales_invoice_id);
