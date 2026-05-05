'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const LineSchema = z.object({
  item_id: z.string().min(1, 'Item is required'),
  quantity_ordered: z.number().min(0.0001, 'Quantity must be > 0'),
  unit_cost: z.number().min(0, 'Unit cost must be ≥ 0'),
})

const POSchema = z.object({
  vendor_id: z.string().min(1, 'Vendor is required'),
  warehouse_id: z.string().min(1, 'Warehouse is required'),
  order_date: z.string().min(1, 'Order date is required'),
  expected_date: z.string().optional(),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type Result = { success: true; id?: string } | { error: string }

export async function createPurchaseOrder(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = POSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()

  const year = new Date().getFullYear()
  const { count } = await supabase
    .from('purchase_orders')
    .select('*', { count: 'exact', head: true })
  const poNumber = `PO-${year}-${String((count ?? 0) + 1).padStart(4, '0')}`

  const subtotal = parsed.data.lines.reduce(
    (sum, l) => sum + l.quantity_ordered * l.unit_cost,
    0
  )

  const { data: po, error: poError } = await supabase
    .from('purchase_orders')
    .insert({
      po_number: poNumber,
      vendor_id: parsed.data.vendor_id,
      warehouse_id: parsed.data.warehouse_id,
      order_date: parsed.data.order_date,
      expected_date: parsed.data.expected_date || null,
      notes: parsed.data.notes || null,
      status: 'draft',
      subtotal,
      total_amount: subtotal,
    })
    .select('id')
    .single()
  if (poError) return { error: poError.message }

  const { error: linesError } = await supabase.from('purchase_order_lines').insert(
    parsed.data.lines.map((l) => ({
      purchase_order_id: po.id,
      item_id: l.item_id,
      quantity_ordered: l.quantity_ordered,
      unit_cost: l.unit_cost,
    }))
  )
  if (linesError) return { error: linesError.message }

  revalidatePath('/purchases')
  return { success: true, id: po.id }
}

export async function confirmPurchaseOrder(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('purchase_orders')
    .update({ status: 'confirmed' })
    .eq('id', id)
    .eq('status', 'draft')
  if (error) return { error: error.message }

  revalidatePath('/purchases')
  revalidatePath(`/purchases/${id}`)
  return { success: true }
}

export async function cancelPurchaseOrder(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('purchase_orders')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .in('status', ['draft', 'confirmed'])
  if (error) return { error: error.message }

  revalidatePath('/purchases')
  revalidatePath(`/purchases/${id}`)
  return { success: true }
}

export async function receivePurchaseOrder(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()

  const { data: rawPo } = await supabase
    .from('purchase_orders')
    .select('id, po_number, warehouse_id, status, purchase_order_lines(item_id, quantity_ordered)')
    .eq('id', id)
    .single()

  type RawPO = {
    id: string
    po_number: string
    warehouse_id: string
    status: string
    purchase_order_lines: { item_id: string; quantity_ordered: number }[]
  }

  const po = rawPo as unknown as RawPO | null
  if (!po) return { error: 'Purchase order not found.' }
  if (po.status !== 'confirmed') return { error: 'Only confirmed orders can be received.' }

  const { data: { user } } = await supabase.auth.getUser()

  for (const line of po.purchase_order_lines) {
    const qty = Number(line.quantity_ordered)

    const { data: existing } = await supabase
      .from('item_warehouse_stock')
      .select('quantity_on_hand')
      .eq('item_id', line.item_id)
      .eq('warehouse_id', po.warehouse_id)
      .single()

    const before = Number(existing?.quantity_on_hand ?? 0)
    const after = before + qty

    const { error: stockErr } = await supabase
      .from('item_warehouse_stock')
      .upsert(
        { item_id: line.item_id, warehouse_id: po.warehouse_id, quantity_on_hand: after },
        { onConflict: 'item_id,warehouse_id' }
      )
    if (stockErr) return { error: stockErr.message }

    await supabase.from('item_transactions').insert({
      item_id: line.item_id,
      warehouse_id: po.warehouse_id,
      transaction_type: 'purchase_receipt',
      reference_id: id,
      reference_number: po.po_number,
      quantity_change: qty,
      quantity_after: after,
      created_by: user?.id ?? null,
    })
  }

  const today = new Date().toISOString().split('T')[0]
  const { error: updateErr } = await supabase
    .from('purchase_orders')
    .update({ status: 'completed', received_date: today })
    .eq('id', id)
  if (updateErr) return { error: updateErr.message }

  revalidatePath('/purchases')
  revalidatePath(`/purchases/${id}`)
  revalidatePath('/items')
  return { success: true }
}
