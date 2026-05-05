'use client'

import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createInvoice } from '@/lib/actions/invoices'

const LineSchema = z.object({
  item_id: z.string().min(1, 'Select an item'),
  quantity: z.number().min(0.0001, 'Quantity must be > 0'),
  unit_price: z.number().min(0, 'Price must be ≥ 0'),
})

const Schema = z.object({
  customer_id: z.string().min(1, 'Customer is required'),
  invoice_date: z.string().min(1, 'Invoice date is required'),
  due_date: z.string().optional(),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type FormValues = z.infer<typeof Schema>

export type CustomerOption = { id: string; name: string; company_name: string | null }
export type ItemOption = {
  id: string
  name: string
  sku: string
  selling_price: number
  unit_abbreviation: string | null
}

interface InvoiceFormProps {
  customers: CustomerOption[]
  items: ItemOption[]
}

export function InvoiceForm({ customers, items }: InvoiceFormProps) {
  const router = useRouter()
  const today = new Date().toISOString().split('T')[0]

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: {
      customer_id: '',
      invoice_date: today,
      due_date: '',
      notes: '',
      lines: [{ item_id: '', quantity: 1, unit_price: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'lines',
  })

  const lines = form.watch('lines')
  const subtotal = lines.reduce((sum, l) => {
    return sum + (Number(l.quantity) || 0) * (Number(l.unit_price) || 0)
  }, 0)

  function handleItemChange(index: number, itemId: string) {
    form.setValue(`lines.${index}.item_id`, itemId)
    const item = items.find((i) => i.id === itemId)
    if (item) {
      form.setValue(`lines.${index}.unit_price`, item.selling_price)
    }
  }

  async function onSubmit(values: FormValues) {
    const result = await createInvoice(values)
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    toast.success('Invoice created.')
    router.push(`/invoices/${result.id}`)
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="inv-customer">Customer *</Label>
          <Select
            value={form.watch('customer_id')}
            onValueChange={(v) => form.setValue('customer_id', v)}
          >
            <SelectTrigger id="inv-customer">
              <SelectValue placeholder="Select customer" />
            </SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.company_name ? `${c.company_name} (${c.name})` : c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.customer_id && (
            <p className="text-xs text-destructive">{form.formState.errors.customer_id.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="inv-date">Invoice Date *</Label>
          <Input id="inv-date" type="date" {...form.register('invoice_date')} />
          {form.formState.errors.invoice_date && (
            <p className="text-xs text-destructive">
              {form.formState.errors.invoice_date.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="inv-due-date">Due Date</Label>
          <Input id="inv-due-date" type="date" {...form.register('due_date')} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="inv-notes">Notes</Label>
        <Textarea
          id="inv-notes"
          {...form.register('notes')}
          rows={2}
          placeholder="Payment terms, internal notes…"
        />
      </div>

      {/* Line items */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Line Items</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ item_id: '', quantity: 1, unit_price: 0 })}
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Line
          </Button>
        </div>

        {typeof form.formState.errors.lines?.message === 'string' && (
          <p className="text-xs text-destructive">{form.formState.errors.lines.message}</p>
        )}

        <div className="rounded-md border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="text-left p-2 pl-3 font-medium">Item</th>
                <th className="text-right p-2 font-medium w-28">Qty</th>
                <th className="text-right p-2 font-medium w-32">Unit Price</th>
                <th className="text-right p-2 font-medium w-32">Total</th>
                <th className="p-2 w-10" />
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => {
                const qty = Number(lines[index]?.quantity) || 0
                const price = Number(lines[index]?.unit_price) || 0
                const lineTotal = qty * price
                return (
                  <tr key={field.id} className="border-b border-border last:border-0">
                    <td className="p-2 pl-3">
                      <Select
                        value={form.watch(`lines.${index}.item_id`)}
                        onValueChange={(v) => handleItemChange(index, v)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue placeholder="Select item" />
                        </SelectTrigger>
                        <SelectContent>
                          {items.map((item) => (
                            <SelectItem key={item.id} value={item.id}>
                              <span className="font-mono text-xs text-muted-foreground mr-1">
                                {item.sku}
                              </span>{' '}
                              {item.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {form.formState.errors.lines?.[index]?.item_id && (
                        <p className="text-xs text-destructive mt-0.5">
                          {form.formState.errors.lines[index].item_id?.message}
                        </p>
                      )}
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-8 text-right"
                        type="number"
                        min="0"
                        step="any"
                        {...form.register(`lines.${index}.quantity`, { valueAsNumber: true })}
                      />
                    </td>
                    <td className="p-2">
                      <Input
                        className="h-8 text-right"
                        type="number"
                        min="0"
                        step="any"
                        {...form.register(`lines.${index}.unit_price`, { valueAsNumber: true })}
                      />
                    </td>
                    <td className="p-2 text-right tabular-nums text-muted-foreground">
                      {lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-2">
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => remove(index)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-border bg-muted/50">
                <td colSpan={3} className="p-2 pl-3 text-right font-semibold">
                  Total
                </td>
                <td className="p-2 text-right tabular-nums font-semibold">
                  {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Creating…' : 'Create Invoice'}
        </Button>
      </div>
    </form>
  )
}
