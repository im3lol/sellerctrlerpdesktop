-- Migration: add exchange_rates, fixed_assets, asset_depreciation_lines,
--            account_budgets, document_attachments, and batch fields
-- Run against the PostgreSQL database (not SQLite).

-- 1. Exchange rates for multi-currency GL
CREATE TABLE IF NOT EXISTS exchange_rates (
  id text PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  organization_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  currency_code text NOT NULL,
  date timestamptz NOT NULL,
  rate numeric(18,6) NOT NULL DEFAULT 1,
  created_by_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS exchange_rates_org_code_date_idx ON exchange_rates (organization_id, currency_code, date);
CREATE INDEX IF NOT EXISTS exchange_rates_org_date_idx ON exchange_rates (organization_id, date);

-- 2. Batch/expiry fields on purchase_receipt_lines
ALTER TABLE purchase_receipt_lines
  ADD COLUMN IF NOT EXISTS batch_no text,
  ADD COLUMN IF NOT EXISTS expiry_date timestamptz;

-- 3. stock_movements balance index (covers balance queries)
CREATE INDEX CONCURRENTLY IF NOT EXISTS stock_movements_balance_idx
  ON stock_movements (organization_id, item_id, warehouse_id, created_at DESC, number DESC);

-- 4. Fixed assets
CREATE TABLE IF NOT EXISTS fixed_assets (
  id text PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  organization_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code text NOT NULL,
  name_ar text NOT NULL,
  category text NOT NULL DEFAULT 'OTHER',
  purchase_date timestamptz NOT NULL,
  purchase_cost numeric(18,4) NOT NULL,
  salvage_value numeric(18,4) NOT NULL DEFAULT 0,
  useful_life_years integer NOT NULL DEFAULT 5,
  depreciation_method text NOT NULL DEFAULT 'SL',
  accumulated_depreciation numeric(18,4) NOT NULL DEFAULT 0,
  net_book_value numeric(18,4) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ACTIVE',
  disposal_date timestamptz,
  disposal_proceeds numeric(18,4),
  gl_asset_account_id text REFERENCES accounts(id),
  gl_accum_deprec_account_id text REFERENCES accounts(id),
  gl_deprec_expense_account_id text REFERENCES accounts(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS fixed_assets_org_code_idx ON fixed_assets (organization_id, code);
CREATE INDEX IF NOT EXISTS fixed_assets_org_status_idx ON fixed_assets (organization_id, status);

-- 5. Asset depreciation lines
CREATE TABLE IF NOT EXISTS asset_depreciation_lines (
  id text PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  organization_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  asset_id text NOT NULL REFERENCES fixed_assets(id) ON DELETE CASCADE,
  period_year integer NOT NULL,
  period_month integer NOT NULL,
  amount numeric(18,4) NOT NULL,
  journal_entry_id text REFERENCES journal_entries(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS asset_deprec_asset_period_idx ON asset_depreciation_lines (asset_id, period_year, period_month);
CREATE INDEX IF NOT EXISTS asset_deprec_org_period_idx ON asset_depreciation_lines (organization_id, period_year, period_month);

-- 6. Account budgets
CREATE TABLE IF NOT EXISTS account_budgets (
  id text PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  organization_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  year integer NOT NULL,
  account_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  amount numeric(18,4) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS account_budgets_org_year_account_idx ON account_budgets (organization_id, year, account_id);
CREATE INDEX IF NOT EXISTS account_budgets_org_year_idx ON account_budgets (organization_id, year);

-- 7. Document attachments (base64 in DB)
CREATE TABLE IF NOT EXISTS document_attachments (
  id text PRIMARY KEY DEFAULT (gen_random_uuid())::text,
  organization_id text NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  file_name text NOT NULL,
  file_size integer NOT NULL,
  mime_type text NOT NULL,
  content text NOT NULL,
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS document_attachments_entity_idx ON document_attachments (organization_id, entity_type, entity_id);
