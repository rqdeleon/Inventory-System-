-- ─────────────────────────────────────────────────────────────────────────────
-- 003: Row Level Security Policies
-- ─────────────────────────────────────────────────────────────────────────────

-- Enable RLS on all tables
ALTER TABLE profiles              ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings              ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories            ENABLE ROW LEVEL SECURITY;
ALTER TABLE units                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE items                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouses            ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_warehouse_stock  ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts              ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders       ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_lines  ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales_order_lines     ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices              ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_lines         ENABLE ROW LEVEL SECURITY;
ALTER TABLE bills                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE bill_lines            ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustments     ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_adjustment_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE item_transactions     ENABLE ROW LEVEL SECURITY;

-- ─── Role helper (reads from JWT — no profiles lookup per query) ─────────────
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role'),
    'viewer'
  )
$$;
GRANT EXECUTE ON FUNCTION public.user_role() TO authenticated, anon;

-- ─── Settings — admin only ───────────────────────────────────────────────────
CREATE POLICY "admin_settings" ON settings
  USING (public.user_role() = 'admin')
  WITH CHECK (public.user_role() = 'admin');

-- ─── Profiles ────────────────────────────────────────────────────────────────
CREATE POLICY "profiles_select" ON profiles FOR SELECT
  USING (id = auth.uid() OR public.user_role() = 'admin');

CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "admin_profiles_all" ON profiles FOR ALL
  USING (public.user_role() = 'admin');

-- ─── Master data: categories ─────────────────────────────────────────────────
CREATE POLICY "read_categories"   ON categories FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_categories"  ON categories FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager'));
CREATE POLICY "update_categories" ON categories FOR UPDATE USING (public.user_role() IN ('admin','manager'));
CREATE POLICY "delete_categories" ON categories FOR DELETE USING (public.user_role() = 'admin');

-- ─── Master data: units ──────────────────────────────────────────────────────
CREATE POLICY "read_units"   ON units FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_units"  ON units FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager'));
CREATE POLICY "update_units" ON units FOR UPDATE USING (public.user_role() IN ('admin','manager'));
CREATE POLICY "delete_units" ON units FOR DELETE USING (public.user_role() = 'admin');

-- ─── Master data: items ──────────────────────────────────────────────────────
CREATE POLICY "read_items"   ON items FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_items"  ON items FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager'));
CREATE POLICY "update_items" ON items FOR UPDATE USING (public.user_role() IN ('admin','manager'));
CREATE POLICY "delete_items" ON items FOR DELETE USING (public.user_role() = 'admin');

-- ─── Master data: warehouses ─────────────────────────────────────────────────
CREATE POLICY "read_warehouses"   ON warehouses FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_warehouses"  ON warehouses FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager'));
CREATE POLICY "update_warehouses" ON warehouses FOR UPDATE USING (public.user_role() IN ('admin','manager'));
CREATE POLICY "delete_warehouses" ON warehouses FOR DELETE USING (public.user_role() = 'admin');

-- ─── item_warehouse_stock ────────────────────────────────────────────────────
CREATE POLICY "read_stock"   ON item_warehouse_stock FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_stock"  ON item_warehouse_stock FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_stock" ON item_warehouse_stock FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_stock" ON item_warehouse_stock FOR DELETE USING (public.user_role() = 'admin');

-- ─── Contacts ────────────────────────────────────────────────────────────────
CREATE POLICY "read_contacts"   ON contacts FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_contacts"  ON contacts FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager'));
CREATE POLICY "update_contacts" ON contacts FOR UPDATE USING (public.user_role() IN ('admin','manager'));
CREATE POLICY "delete_contacts" ON contacts FOR DELETE USING (public.user_role() IN ('admin','manager'));

-- ─── Purchase Orders ─────────────────────────────────────────────────────────
CREATE POLICY "read_po"   ON purchase_orders FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_po"  ON purchase_orders FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_po" ON purchase_orders FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_po" ON purchase_orders FOR DELETE USING (public.user_role() IN ('admin','manager'));

CREATE POLICY "read_pol"   ON purchase_order_lines FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_pol"  ON purchase_order_lines FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_pol" ON purchase_order_lines FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_pol" ON purchase_order_lines FOR DELETE USING (public.user_role() IN ('admin','manager'));

-- ─── Sales Orders ────────────────────────────────────────────────────────────
CREATE POLICY "read_so"   ON sales_orders FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_so"  ON sales_orders FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_so" ON sales_orders FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_so" ON sales_orders FOR DELETE USING (public.user_role() IN ('admin','manager'));

CREATE POLICY "read_sol"   ON sales_order_lines FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_sol"  ON sales_order_lines FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_sol" ON sales_order_lines FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_sol" ON sales_order_lines FOR DELETE USING (public.user_role() IN ('admin','manager'));

-- ─── Invoices ────────────────────────────────────────────────────────────────
CREATE POLICY "read_inv"   ON invoices FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_inv"  ON invoices FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_inv" ON invoices FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_inv" ON invoices FOR DELETE USING (public.user_role() IN ('admin','manager'));

CREATE POLICY "read_invl"   ON invoice_lines FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_invl"  ON invoice_lines FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_invl" ON invoice_lines FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_invl" ON invoice_lines FOR DELETE USING (public.user_role() IN ('admin','manager'));

-- ─── Bills ───────────────────────────────────────────────────────────────────
CREATE POLICY "read_bills"   ON bills FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_bills"  ON bills FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_bills" ON bills FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_bills" ON bills FOR DELETE USING (public.user_role() IN ('admin','manager'));

CREATE POLICY "read_billl"   ON bill_lines FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_billl"  ON bill_lines FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_billl" ON bill_lines FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_billl" ON bill_lines FOR DELETE USING (public.user_role() IN ('admin','manager'));

-- ─── Stock Adjustments ───────────────────────────────────────────────────────
CREATE POLICY "read_adj"   ON stock_adjustments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_adj"  ON stock_adjustments FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "update_adj" ON stock_adjustments FOR UPDATE USING (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_adj" ON stock_adjustments FOR DELETE USING (public.user_role() IN ('admin','manager'));

CREATE POLICY "read_adjl"   ON stock_adjustment_lines FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "write_adjl"  ON stock_adjustment_lines FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
CREATE POLICY "delete_adjl" ON stock_adjustment_lines FOR DELETE USING (public.user_role() IN ('admin','manager'));

-- ─── Item Transactions (audit ledger — no DELETE policy intentionally) ───────
CREATE POLICY "read_txn"   ON item_transactions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "insert_txn" ON item_transactions FOR INSERT WITH CHECK (public.user_role() IN ('admin','manager','staff'));
