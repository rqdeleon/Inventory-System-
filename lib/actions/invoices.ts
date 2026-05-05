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

const InvoiceSchema = z.object({
  customer_id: z.string().min(1, 'Customer is required'),
  invoice_date: z.string().min(1, 'Invoice date is required'),
  due_date: z.string().optional(),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type Result = { success: true; id?: string } | { error: string }

export async function createInvoice(data: unknown): Promise<Result> {
  try {
    await requireRole(['admin', 'manager', 'staff'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const parsed = InvoiceSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Validation failed.' }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const year = new Date().getFullYear()
  const { count } = await supabase
    .from('invoices')
    .select('*', { count: 'exact', head: true })
  const invoiceNumber = `INV-${year}-${String((count ?? 0) + 1).padStart(4, '0')}`

  const subtotal = parsed.data.lines.reduce(
    (sum, l) => sum + l.quantity * l.unit_price,
    0
  )

  const { data: inv, error: invError } = await supabase
    .from('invoices')
    .insert({
      invoice_number: invoiceNumber,
      customer_id: parsed.data.customer_id,
      invoice_date: parsed.data.invoice_date,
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
  if (invError) return { error: invError.message }

  const { error: linesError } = await supabase.from('invoice_lines').insert(
    parsed.data.lines.map((l) => ({
      invoice_id: inv.id,
      item_id: l.item_id,
      quantity: l.quantity,
      unit_price: l.unit_price,
    }))
  )
  if (linesError) return { error: linesError.message }

  revalidatePath('/invoices')
  return { success: true, id: inv.id }
}

export async function confirmInvoice(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('invoices')
    .update({ status: 'confirmed' })
    .eq('id', id)
    .eq('status', 'draft')
  if (error) return { error: error.message }

  revalidatePath('/invoices')
  revalidatePath(`/invoices/${id}`)
  return { success: true }
}

export async function markInvoicePaid(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()

  const { data: inv, error: fetchErr } = await supabase
    .from('invoices')
    .select('total_amount, status')
    .eq('id', id)
    .single()
  if (fetchErr || !inv) return { error: 'Invoice not found.' }
  if (inv.status !== 'confirmed') return { error: 'Only issued invoices can be marked paid.' }

  const { error } = await supabase
    .from('invoices')
    .update({ status: 'completed', amount_paid: inv.total_amount })
    .eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/invoices')
  revalidatePath(`/invoices/${id}`)
  return { success: true }
}

export async function cancelInvoice(id: string): Promise<Result> {
  try {
    await requireRole(['admin', 'manager'])
  } catch {
    return { error: 'Insufficient permissions.' }
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('invoices')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .in('status', ['draft', 'confirmed'])
  if (error) return { error: error.message }

  revalidatePath('/invoices')
  revalidatePath(`/invoices/${id}`)
  return { success: true }
}
