'use server'
import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'

const LineSchema = z.object({
  item_id: z.string().min(1, 'Item is required'),
  quantity: z.number().min(0.0001, 'Quantity must be > 0'),
  unit_cost: z.number().min(0, 'Cost must be ≥ 0'),
})

const BillSchema = z.object({
  vendor_id: z.string().min(1, 'Vendor is required'),
  bill_date: z.string().min(1, 'Bill date is required'),
  due_date: z.string().optional(),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type Result = { success: true; id?: string } | { error: string }

export async function createBill(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = BillSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const year = new Date().getFullYear()
  const { count } = await supabase
    .from('bills')
    .select('*', { count: 'exact', head: true })
  const billNumber = `BILL-${year}-${String((count ?? 0) + 1).padStart(4, '0')}`

  const subtotal = parsed.data.lines.reduce(
    (sum, l) => sum + l.quantity * l.unit_cost,
    0
  )

  const { data: bill, error: billError } = await supabase
    .from('bills')
    .insert({
      bill_number: billNumber,
      vendor_id: parsed.data.vendor_id,
      bill_date: parsed.data.bill_date,
      due_date: parsed.data.due_date || null,
      notes: parsed.data.notes || null,
      status: 'draft',
      subtotal,
      total_amount: subtotal,
      amount_paid: 0,
      created_by: user?.id ?? null,
    })
    .select('id')
    .single()
  if (billError) return { error: billError.message }

  const { error: linesError } = await supabase.from('bill_lines').insert(
    parsed.data.lines.map((l) => ({
      bill_id: bill.id,
      item_id: l.item_id,
      quantity: l.quantity,
      unit_cost: l.unit_cost,
    }))
  )
  if (linesError) return { error: linesError.message }

  revalidatePath('/bills')
  return { success: true, id: bill.id }
}

export async function confirmBill(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('bills')
    .update({ status: 'confirmed' })
    .eq('id', id)
    .eq('status', 'draft')
  if (error) return { error: error.message }

  revalidatePath('/bills')
  revalidatePath(`/bills/${id}`)
  return { success: true }
}

export async function markBillPaid(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()

  const { data: bill, error: fetchErr } = await supabase
    .from('bills')
    .select('total_amount, status')
    .eq('id', id)
    .single()
  if (fetchErr || !bill) return { error: 'Bill not found.' }
  if (bill.status !== 'confirmed') return { error: 'Only received bills can be marked paid.' }

  const { error } = await supabase
    .from('bills')
    .update({ status: 'completed', amount_paid: bill.total_amount })
    .eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/bills')
  revalidatePath(`/bills/${id}`)
  return { success: true }
}

export async function cancelBill(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('bills')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .in('status', ['draft', 'confirmed'])
  if (error) return { error: error.message }

  revalidatePath('/bills')
  revalidatePath(`/bills/${id}`)
  return { success: true }
}
