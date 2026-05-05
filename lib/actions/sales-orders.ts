'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const LineSchema = z.object({
  item_id: z.string().min(1, 'Item is required'),
  quantity: z.number().min(0.0001, 'Quantity must be > 0'),
  unit_price: z.number().min(0, 'Price must be ≥ 0'),
})

const SOSchema = z.object({
  customer_id: z.string().min(1, 'Customer is required'),
  warehouse_id: z.string().min(1, 'Warehouse is required'),
  order_date: z.string().min(1, 'Order date is required'),
  expected_date: z.string().optional(),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type Result = { success: true; id?: string } | { error: string }

export async function createSalesOrder(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = SOSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()

  const year = new Date().getFullYear()
  const { count } = await supabase
    .from('sales_orders')
    .select('*', { count: 'exact', head: true })
  const soNumber = `SO-${year}-${String((count ?? 0) + 1).padStart(4, '0')}`

  const subtotal = parsed.data.lines.reduce(
    (sum, l) => sum + l.quantity * l.unit_price,
    0
  )

  const { data: so, error: soError } = await supabase
    .from('sales_orders')
    .insert({
      so_number: soNumber,
      customer_id: parsed.data.customer_id,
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
  if (soError) return { error: soError.message }

  const { error: linesError } = await supabase.from('sales_order_lines').insert(
    parsed.data.lines.map((l) => ({
      sales_order_id: so.id,
      item_id: l.item_id,
      quantity: l.quantity,
      unit_price: l.unit_price,
    }))
  )
  if (linesError) return { error: linesError.message }

  revalidatePath('/sales')
  return { success: true, id: so.id }
}

export async function confirmSalesOrder(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('sales_orders')
    .update({ status: 'confirmed' })
    .eq('id', id)
    .eq('status', 'draft')
  if (error) return { error: error.message }

  revalidatePath('/sales')
  revalidatePath(`/sales/${id}`)
  return { success: true }
}

export async function cancelSalesOrder(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('sales_orders')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .in('status', ['draft', 'confirmed'])
  if (error) return { error: error.message }

  revalidatePath('/sales')
  revalidatePath(`/sales/${id}`)
  return { success: true }
}

export async function fulfillSalesOrder(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()

  const { data: rawSo } = await supabase
    .from('sales_orders')
    .select('id, so_number, warehouse_id, status, sales_order_lines(item_id, quantity)')
    .eq('id', id)
    .single()

  type RawSO = {
    id: string
    so_number: string
    warehouse_id: string
    status: string
    sales_order_lines: { item_id: string; quantity: number }[]
  }

  const so = rawSo as unknown as RawSO | null
  if (!so) return { error: 'Sales order not found.' }
  if (so.status !== 'confirmed') return { error: 'Only confirmed orders can be fulfilled.' }

  const { data: { user } } = await supabase.auth.getUser()

  for (const line of so.sales_order_lines) {
    const qty = Number(line.quantity)

    const { data: existing } = await supabase
      .from('item_warehouse_stock')
      .select('quantity_on_hand')
      .eq('item_id', line.item_id)
      .eq('warehouse_id', so.warehouse_id)
      .single()

    const before = Number(existing?.quantity_on_hand ?? 0)
    if (before < qty) {
      return { error: `Insufficient stock for one or more items.` }
    }
    const after = before - qty

    const { error: stockErr } = await supabase
      .from('item_warehouse_stock')
      .upsert(
        { item_id: line.item_id, warehouse_id: so.warehouse_id, quantity_on_hand: after },
        { onConflict: 'item_id,warehouse_id' }
      )
    if (stockErr) return { error: stockErr.message }

    await supabase.from('item_transactions').insert({
      item_id: line.item_id,
      warehouse_id: so.warehouse_id,
      transaction_type: 'sale_fulfillment',
      reference_id: id,
      reference_number: so.so_number,
      quantity_change: -qty,
      quantity_after: after,
      created_by: user?.id ?? null,
    })
  }

  const today = new Date().toISOString().split('T')[0]
  const { error: updateErr } = await supabase
    .from('sales_orders')
    .update({ status: 'completed', shipped_date: today })
    .eq('id', id)
  if (updateErr) return { error: updateErr.message }

  revalidatePath('/sales')
  revalidatePath(`/sales/${id}`)
  revalidatePath('/items')
  return { success: true }
}
