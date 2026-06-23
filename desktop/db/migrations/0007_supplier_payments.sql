CREATE TABLE desktop_supplier_payments (
  id TEXT PRIMARY KEY NOT NULL,
  organization_id TEXT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  purchase_invoice_id TEXT NOT NULL REFERENCES desktop_purchase_invoices(id) ON DELETE RESTRICT,
  supplier_id TEXT NOT NULL REFERENCES business_partners(id) ON DELETE RESTRICT,
  payment_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')),
  method TEXT NOT NULL DEFAULT 'CASH' CHECK (method IN ('CASH', 'BANK', 'CARD', 'WALLET', 'OTHER')),
  reference TEXT,
  notes TEXT,
  invoice_total INTEGER NOT NULL DEFAULT 0,
  previously_paid INTEGER NOT NULL DEFAULT 0,
  amount INTEGER NOT NULL CHECK (amount > 0),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER)),
  updated_at INTEGER NOT NULL DEFAULT (CAST(unixepoch('subsec') * 1000 AS INTEGER))
) STRICT;
CREATE UNIQUE INDEX desktop_supplier_payments_org_number_idx ON desktop_supplier_payments(organization_id, number);
CREATE INDEX desktop_supplier_payments_invoice_idx ON desktop_supplier_payments(purchase_invoice_id);
