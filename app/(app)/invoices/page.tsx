import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { InvoicesTable } from '@/components/inventory/invoices/invoices-table'
import type { InvoiceRow, InvoiceStatus } from '@/components/inventory/invoices/columns'

export default async function InvoicesPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('invoices')
    .select('id, invoice_number, status, invoice_date, due_date, total_amount, amount_paid, customer:contacts(name)')
    .order('created_at', { ascending: false })

  type RawInvoice = {
    id: string
    invoice_number: string
    status: string
    invoice_date: string
    due_date: string | null
    total_amount: number
    amount_paid: number
    customer: { name: string } | { name: string }[] | null
  }

  const rows: InvoiceRow[] = ((data ?? []) as unknown as RawInvoice[]).map((inv) => ({
    id: inv.id,
    invoice_number: inv.invoice_number,
    status: inv.status as InvoiceStatus,
    invoice_date: inv.invoice_date,
    due_date: inv.due_date,
    total_amount: Number(inv.total_amount),
    amount_paid: Number(inv.amount_paid),
    customer_name: Array.isArray(inv.customer)
      ? (inv.customer[0]?.name ?? null)
      : (inv.customer?.name ?? null),
  }))

  return <InvoicesTable data={rows} />
}
