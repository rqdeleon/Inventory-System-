-- ─────────────────────────────────────────────────────────────────────────────
-- 001: Initial Schema — Zoho Inventory MVP
-- ─────────────────────────────────────────────────────────────────────────────

-- Enums
CREATE TYPE app_role AS ENUM ('admin', 'manager', 'staff', 'viewer');
CREATE TYPE order_status AS ENUM ('draft', 'confirmed', 'processing', 'completed', 'cancelled');
CREATE TYPE contact_type AS ENUM ('customer', 'vendor', 'both');
CREATE TYPE adjustment_reason AS ENUM ('damaged', 'expired', 'returned', 'opening_stock', 'stocktake_correction', 'other');
CREATE TYPE transaction_type AS ENUM ('purchase_receipt', 'purchase_return', 'sale_fulfillment', 'sale_return', 'stock_adjustment', 'opening_stock');

-- ─── Settings (company config) ───────────────────────────────────────────────
-- Columns match existing (app)/layout.tsx query: company_name, company_email, company_address
CREATE TABLE settings (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name    text NOT NULL DEFAULT 'My Company',
  company_email   text,
  company_address text,
  company_phone   text,
  logo_url        text,
  currency        text NOT NULL DEFAULT 'PHP',
  timezone        text NOT NULL DEFAULT 'Asia/Manila',
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
INSERT INTO settings (company_name) VALUES ('My Company');

-- ─── Profiles (extends auth.users) ──────────────────────────────────────────
CREATE TABLE profiles (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL,
  name       text,
  role       app_role NOT NULL DEFAULT 'viewer',
  avatar_url text,
  is_active  boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ─── Units of measure ────────────────────────────────────────────────────────
CREATE TABLE units (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text NOT NULL,
  abbreviation text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- ─── Categories (self-referencing, one level nesting for MVP) ────────────────
CREATE TABLE categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  description text,
  parent_id   uuid REFERENCES categories(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ─── Items (product catalog) ─────────────────────────────────────────────────
CREATE TABLE items (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku           text UNIQUE NOT NULL,
  name          text NOT NULL,
  description   text,
  category_id   uuid REFERENCES categories(id) ON DELETE SET NULL,
  unit_id       uuid REFERENCES units(id) ON DELETE RESTRICT,
  cost_price    numeric(15,4) NOT NULL DEFAULT 0,
  selling_price numeric(15,4) NOT NULL DEFAULT 0,
  reorder_point numeric(15,4) NOT NULL DEFAULT 0,
  is_active     boolean NOT NULL DEFAULT true,
  image_url     text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- ─── Warehouses ──────────────────────────────────────────────────────────────
CREATE TABLE warehouses (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL,
  address    text,
  is_active  boolean NOT NULL DEFAULT true,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO warehouses (name, is_default) VALUES ('Main Warehouse', true);

-- ─── Stock levels per item per warehouse ─────────────────────────────────────
CREATE TABLE item_warehouse_stock (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id            uuid NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  warehouse_id       uuid NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  quantity_on_hand   numeric(15,4) NOT NULL DEFAULT 0,
  quantity_reserved  numeric(15,4) NOT NULL DEFAULT 0,
  quantity_available numeric(15,4) GENERATED ALWAYS AS (quantity_on_hand - quantity_reserved) STORED,
  updated_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE(item_id, warehouse_id)
);

-- ─── Contacts (customers + vendors unified) ──────────────────────────────────
CREATE TABLE contacts (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type         contact_type NOT NULL DEFAULT 'customer',
  name         text NOT NULL,
  company_name text,
  email        text,
  phone        text,
  address      text,
  notes        text,
  is_active    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

-- ─── Purchase Orders ─────────────────────────────────────────────────────────
CREATE TABLE purchase_orders (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number     text UNIQUE NOT NULL,
  vendor_id     uuid NOT NULL REFERENCES contacts(id),
  warehouse_id  uuid NOT NULL REFERENCES warehouses(id),
  status        order_status NOT NULL DEFAULT 'draft',
  order_date    date NOT NULL DEFAULT CURRENT_DATE,
  expected_date date,
  received_date date,
  notes         text,
  subtotal      numeric(15,4) NOT NULL DEFAULT 0,
  total_amount  numeric(15,4) NOT NULL DEFAULT 0,
  created_by    uuid REFERENCES profiles(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE purchase_order_lines (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id uuid NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  item_id           uuid NOT NULL REFERENCES items(id),
  quantity_ordered  numeric(15,4) NOT NULL,
  quantity_received numeric(15,4) NOT NULL DEFAULT 0,
  unit_cost         numeric(15,4) NOT NULL,
  line_total        numeric(15,4) GENERATED ALWAYS AS (quantity_ordered * unit_cost) STORED,
  created_at        timestamptz NOT NULL DEFAULT now()
);

-- ─── Sales Orders ────────────────────────────────────────────────────────────
CREATE TABLE sales_orders (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  so_number     text UNIQUE NOT NULL,
  customer_id   uuid NOT NULL REFERENCES contacts(id),
  warehouse_id  uuid NOT NULL REFERENCES warehouses(id),
  status        order_status NOT NULL DEFAULT 'draft',
  order_date    date NOT NULL DEFAULT CURRENT_DATE,
  expected_date date,
  shipped_date  date,
  notes         text,
  subtotal      numeric(15,4) NOT NULL DEFAULT 0,
  total_amount  numeric(15,4) NOT NULL DEFAULT 0,
  created_by    uuid REFERENCES profiles(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sales_order_lines (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_order_id uuid NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  item_id        uuid NOT NULL REFERENCES items(id),
  quantity       numeric(15,4) NOT NULL,
  unit_price     numeric(15,4) NOT NULL,
  line_total     numeric(15,4) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- ─── Invoices ────────────────────────────────────────────────────────────────
CREATE TABLE invoices (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text UNIQUE NOT NULL,
  sales_order_id uuid REFERENCES sales_orders(id),
  customer_id    uuid NOT NULL REFERENCES contacts(id),
  status         order_status NOT NULL DEFAULT 'draft',
  invoice_date   date NOT NULL DEFAULT CURRENT_DATE,
  due_date       date,
  notes          text,
  subtotal       numeric(15,4) NOT NULL DEFAULT 0,
  total_amount   numeric(15,4) NOT NULL DEFAULT 0,
  amount_paid    numeric(15,4) NOT NULL DEFAULT 0,
  created_by     uuid REFERENCES profiles(id),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE invoice_lines (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  item_id    uuid NOT NULL REFERENCES items(id),
  quantity   numeric(15,4) NOT NULL,
  unit_price numeric(15,4) NOT NULL,
  line_total numeric(15,4) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ─── Bills ───────────────────────────────────────────────────────────────────
CREATE TABLE bills (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_number       text UNIQUE NOT NULL,
  purchase_order_id uuid REFERENCES purchase_orders(id),
  vendor_id         uuid NOT NULL REFERENCES contacts(id),
  status            order_status NOT NULL DEFAULT 'draft',
  bill_date         date NOT NULL DEFAULT CURRENT_DATE,
  due_date          date,
  notes             text,
  subtotal          numeric(15,4) NOT NULL DEFAULT 0,
  total_amount      numeric(15,4) NOT NULL DEFAULT 0,
  amount_paid       numeric(15,4) NOT NULL DEFAULT 0,
  created_by        uuid REFERENCES profiles(id),
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE bill_lines (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id    uuid NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
  item_id    uuid NOT NULL REFERENCES items(id),
  quantity   numeric(15,4) NOT NULL,
  unit_cost  numeric(15,4) NOT NULL,
  line_total numeric(15,4) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ─── Stock Adjustments ───────────────────────────────────────────────────────
CREATE TABLE stock_adjustments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  adj_number   text UNIQUE NOT NULL,
  warehouse_id uuid NOT NULL REFERENCES warehouses(id),
  reason       adjustment_reason NOT NULL,
  notes        text,
  adjusted_by  uuid REFERENCES profiles(id),
  adjusted_at  timestamptz NOT NULL DEFAULT now(),
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE stock_adjustment_lines (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_adjustment_id uuid NOT NULL REFERENCES stock_adjustments(id) ON DELETE CASCADE,
  item_id             uuid NOT NULL REFERENCES items(id),
  quantity_change     numeric(15,4) NOT NULL,
  quantity_before     numeric(15,4) NOT NULL,
  quantity_after      numeric(15,4) NOT NULL,
  created_at          timestamptz NOT NULL DEFAULT now()
);

-- ─── Item Transactions (immutable audit ledger) ──────────────────────────────
CREATE TABLE item_transactions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id          uuid NOT NULL REFERENCES items(id),
  warehouse_id     uuid NOT NULL REFERENCES warehouses(id),
  transaction_type transaction_type NOT NULL,
  reference_id     uuid,
  reference_number text,
  quantity_change  numeric(15,4) NOT NULL,
  quantity_after   numeric(15,4) NOT NULL,
  notes            text,
  created_by       uuid REFERENCES profiles(id),
  created_at       timestamptz NOT NULL DEFAULT now()
);

-- ─── Indexes ─────────────────────────────────────────────────────────────────
CREATE INDEX idx_items_category    ON items(category_id);
CREATE INDEX idx_items_sku         ON items(sku);
CREATE INDEX idx_contacts_type     ON contacts(type);
CREATE INDEX idx_po_vendor         ON purchase_orders(vendor_id);
CREATE INDEX idx_po_status         ON purchase_orders(status);
CREATE INDEX idx_so_customer       ON sales_orders(customer_id);
CREATE INDEX idx_so_status         ON sales_orders(status);
CREATE INDEX idx_inv_customer      ON invoices(customer_id);
CREATE INDEX idx_inv_status        ON invoices(status);
CREATE INDEX idx_bills_vendor      ON bills(vendor_id);
CREATE INDEX idx_stock_item        ON item_warehouse_stock(item_id);
CREATE INDEX idx_txn_item          ON item_transactions(item_id);
CREATE INDEX idx_txn_warehouse     ON item_transactions(warehouse_id);
CREATE INDEX idx_txn_created       ON item_transactions(created_at DESC);
