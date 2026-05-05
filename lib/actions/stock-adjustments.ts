'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const REASONS = [
  'damaged',
  'expired',
  'returned',
  'opening_stock',
  'stocktake_correction',
  'other',
] as const

const LineSchema = z.object({
  item_id: z.string().min(1, 'Item is required'),
  quantity_change: z.number().refine((n) => n !== 0, 'Quantity change must not be zero'),
})

const AdjSchema = z.object({
  warehouse_id: z.string().min(1, 'Warehouse is required'),
  reason: z.enum(REASONS),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type Result = { success: true; id?: string } | { error: string }

export async function createAdjustment(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = AdjSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const year = new Date().getFullYear()
  const { count } = await supabase
    .from('stock_adjustments')
    .select('*', { count: 'exact', head: true })
  const adjNumber = `ADJ-${year}-${String((count ?? 0) + 1).padStart(4, '0')}`

  const { data: adj, error: adjError } = await supabase
    .from('stock_adjustments')
    .insert({
      adj_number: adjNumber,
      warehouse_id: parsed.data.warehouse_id,
      reason: parsed.data.reason,
      notes: parsed.data.notes || null,
      adjusted_by: user?.id ?? null,
    })
    .select('id')
    .single()
  if (adjError) return { error: adjError.message }

  for (const line of parsed.data.lines) {
    const { data: existing } = await supabase
      .from('item_warehouse_stock')
      .select('quantity_on_hand')
      .eq('item_id', line.item_id)
      .eq('warehouse_id', parsed.data.warehouse_id)
      .single()

    const before = Number(existing?.quantity_on_hand ?? 0)
    const after = Math.max(0, before + line.quantity_change)

    const { error: stockErr } = await supabase
      .from('item_warehouse_stock')
      .upsert(
        {
          item_id: line.item_id,
          warehouse_id: parsed.data.warehouse_id,
          quantity_on_hand: after,
        },
        { onConflict: 'item_id,warehouse_id' }
      )
    if (stockErr) return { error: stockErr.message }

    const { error: adjLineErr } = await supabase.from('stock_adjustment_lines').insert({
      stock_adjustment_id: adj.id,
      item_id: line.item_id,
      quantity_change: line.quantity_change,
      quantity_before: before,
      quantity_after: after,
    })
    if (adjLineErr) return { error: adjLineErr.message }

    await supabase.from('item_transactions').insert({
      item_id: line.item_id,
      warehouse_id: parsed.data.warehouse_id,
      transaction_type: 'stock_adjustment',
      reference_id: adj.id,
      reference_number: adjNumber,
      quantity_change: line.quantity_change,
      quantity_after: after,
      created_by: user?.id ?? null,
    })
  }

  revalidatePath('/adjustments')
  revalidatePath('/items')
  return { success: true, id: adj.id }
}
