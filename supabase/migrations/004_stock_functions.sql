-- ─────────────────────────────────────────────────────────────────────────────
-- 004: Stock RPC Functions (atomic, run as transactions)
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Order number generator ──────────────────────────────────────────────────
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1000;

CREATE OR REPLACE FUNCTION generate_order_number(prefix text)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  seq_val bigint;
  year_part text;
BEGIN
  seq_val := nextval('order_number_seq');
  year_part := to_char(now(), 'YYYY');
  RETURN prefix || '-' || year_part || '-' || lpad(seq_val::text, 4, '0');
END;
$$;

-- ─── Receive Purchase Order ──────────────────────────────────────────────────
-- Increments stock, writes audit ledger, marks PO completed
CREATE OR REPLACE FUNCTION receive_purchase_order(
  p_po_id     uuid,
  p_lines     jsonb,   -- [{ item_id, warehouse_id, quantity_received }]
  p_user_id   uuid
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  line            jsonb;
  v_item_id       uuid;
  v_warehouse_id  uuid;
  v_qty           numeric;
  v_qty_after     numeric;
  v_po_number     text;
BEGIN
  SELECT po_number INTO v_po_number FROM purchase_orders WHERE id = p_po_id;

  FOR line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
    v_item_id      := (line->>'item_id')::uuid;
    v_warehouse_id := (line->>'warehouse_id')::uuid;
    v_qty          := (line->>'quantity_received')::numeric;

    INSERT INTO item_warehouse_stock (item_id, warehouse_id, quantity_on_hand)
    VALUES (v_item_id, v_warehouse_id, v_qty)
    ON CONFLICT (item_id, warehouse_id) DO UPDATE
    SET quantity_on_hand = item_warehouse_stock.quantity_on_hand + v_qty,
        updated_at       = now();

    SELECT quantity_on_hand INTO v_qty_after
    FROM item_warehouse_stock
    WHERE item_id = v_item_id AND warehouse_id = v_warehouse_id;

    INSERT INTO item_transactions (
      item_id, warehouse_id, transaction_type,
      reference_id, reference_number, quantity_change, quantity_after, created_by
    ) VALUES (
      v_item_id, v_warehouse_id, 'purchase_receipt',
      p_po_id, v_po_number, v_qty, v_qty_after, p_user_id
    );

    UPDATE purchase_order_lines
    SET quantity_received = quantity_received + v_qty
    WHERE purchase_order_id = p_po_id AND item_id = v_item_id;
  END LOOP;

  UPDATE purchase_orders
  SET status = 'completed', received_date = CURRENT_DATE, updated_at = now()
  WHERE id = p_po_id;
END;
$$;

-- ─── Fulfill Sales Order ─────────────────────────────────────────────────────
-- Decrements stock, releases reserved quantity, writes audit ledger
CREATE OR REPLACE FUNCTION fulfill_sales_order(
  p_so_id     uuid,
  p_lines     jsonb,   -- [{ item_id, warehouse_id, quantity }]
  p_user_id   uuid
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  line            jsonb;
  v_item_id       uuid;
  v_warehouse_id  uuid;
  v_qty           numeric;
  v_qty_after     numeric;
  v_so_number     text;
BEGIN
  SELECT so_number INTO v_so_number FROM sales_orders WHERE id = p_so_id;

  FOR line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
    v_item_id      := (line->>'item_id')::uuid;
    v_warehouse_id := (line->>'warehouse_id')::uuid;
    v_qty          := (line->>'quantity')::numeric;

    UPDATE item_warehouse_stock
    SET quantity_on_hand  = quantity_on_hand - v_qty,
        quantity_reserved = GREATEST(quantity_reserved - v_qty, 0),
        updated_at        = now()
    WHERE item_id = v_item_id AND warehouse_id = v_warehouse_id;

    SELECT quantity_on_hand INTO v_qty_after
    FROM item_warehouse_stock
    WHERE item_id = v_item_id AND warehouse_id = v_warehouse_id;

    INSERT INTO item_transactions (
      item_id, warehouse_id, transaction_type,
      reference_id, reference_number, quantity_change, quantity_after, created_by
    ) VALUES (
      v_item_id, v_warehouse_id, 'sale_fulfillment',
      p_so_id, v_so_number, -v_qty, v_qty_after, p_user_id
    );
  END LOOP;

  UPDATE sales_orders
  SET status = 'completed', shipped_date = CURRENT_DATE, updated_at = now()
  WHERE id = p_so_id;
END;
$$;

-- ─── Apply Stock Adjustment ──────────────────────────────────────────────────
-- Adjusts stock by delta (positive or negative), writes audit ledger
CREATE OR REPLACE FUNCTION apply_stock_adjustment(
  p_adj_id    uuid,
  p_lines     jsonb,   -- [{ item_id, warehouse_id, quantity_change }]
  p_user_id   uuid
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  line            jsonb;
  v_item_id       uuid;
  v_warehouse_id  uuid;
  v_delta         numeric;
  v_qty_before    numeric;
  v_qty_after     numeric;
  v_adj_number    text;
BEGIN
  SELECT adj_number INTO v_adj_number FROM stock_adjustments WHERE id = p_adj_id;

  FOR line IN SELECT * FROM jsonb_array_elements(p_lines) LOOP
    v_item_id      := (line->>'item_id')::uuid;
    v_warehouse_id := (line->>'warehouse_id')::uuid;
    v_delta        := (line->>'quantity_change')::numeric;

    SELECT COALESCE(quantity_on_hand, 0) INTO v_qty_before
    FROM item_warehouse_stock
    WHERE item_id = v_item_id AND warehouse_id = v_warehouse_id;

    v_qty_after := v_qty_before + v_delta;

    INSERT INTO item_warehouse_stock (item_id, warehouse_id, quantity_on_hand)
    VALUES (v_item_id, v_warehouse_id, v_qty_after)
    ON CONFLICT (item_id, warehouse_id) DO UPDATE
    SET quantity_on_hand = v_qty_after,
        updated_at       = now();

    INSERT INTO stock_adjustment_lines (
      stock_adjustment_id, item_id, quantity_change, quantity_before, quantity_after
    ) VALUES (p_adj_id, v_item_id, v_delta, v_qty_before, v_qty_after);

    INSERT INTO item_transactions (
      item_id, warehouse_id, transaction_type,
      reference_id, reference_number, quantity_change, quantity_after, created_by
    ) VALUES (
      v_item_id, v_warehouse_id, 'stock_adjustment',
      p_adj_id, v_adj_number, v_delta, v_qty_after, p_user_id
    );
  END LOOP;
END;
$$;
