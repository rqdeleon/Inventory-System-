import { createClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/auth/session'
import { BillsTable } from '@/components/inventory/bills/bills-table'
import type { BillRow, BillStatus } from '@/components/inventory/bills/columns'

export default async function BillsPage() {
  await requireAuth()
  const supabase = await createClient()

  const { data } = await supabase
    .from('bills')
    .select('id, bill_number, status, bill_date, due_date, total_amount, amount_paid, vendor:contacts(name)')
    .order('created_at', { ascending: false })

  type RawBill = {
    id: string
    bill_number: string
    status: string
    bill_date: string
    due_date: string | null
    total_amount: number
    amount_paid: number
    vendor: { name: string } | { name: string }[] | null
  }

  const rows: BillRow[] = ((data ?? []) as unknown as RawBill[]).map((bill) => ({
    id: bill.id,
    bill_number: bill.bill_number,
    status: bill.status as BillStatus,
    bill_date: bill.bill_date,
    due_date: bill.due_date,
    total_amount: Number(bill.total_amount),
    amount_paid: Number(bill.amount_paid),
    vendor_name: Array.isArray(bill.vendor)
      ? (bill.vendor[0]?.name ?? null)
      : (bill.vendor?.name ?? null),
  }))

  return <BillsTable data={rows} />
}
