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
import { createAdjustment } from '@/lib/actions/stock-adjustments'
import { REASON_LABEL, type AdjustmentReason } from './columns'

const REASONS: AdjustmentReason[] = [
  'damaged',
  'expired',
  'returned',
  'opening_stock',
  'stocktake_correction',
  'other',
]

const LineSchema = z.object({
  item_id: z.string().min(1, 'Select an item'),
  quantity_change: z
    .number()
    .refine((n) => n !== 0, 'Must not be zero'),
})

const Schema = z.object({
  warehouse_id: z.string().min(1, 'Warehouse is required'),
  reason: z.enum([
    'damaged',
    'expired',
    'returned',
    'opening_stock',
    'stocktake_correction',
    'other',
  ]),
  notes: z.string().max(1000).optional(),
  lines: z.array(LineSchema).min(1, 'At least one line item is required'),
})

type FormValues = z.infer<typeof Schema>

export type WarehouseOption = { id: string; name: string }
export type ItemOption = {
  id: string
  name: string
  sku: string
  unit_abbreviation: string | null
}

interface AdjustmentFormProps {
  warehouses: WarehouseOption[]
  items: ItemOption[]
}

export function AdjustmentForm({ warehouses, items }: AdjustmentFormProps) {
  const router = useRouter()

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: {
      warehouse_id: '',
      reason: 'stocktake_correction',
      notes: '',
      lines: [{ item_id: '', quantity_change: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'lines',
  })

  async function onSubmit(values: FormValues) {
    const result = await createAdjustment(values)
    if ('error' in result) {
      toast.error(result.error)
      return
    }
    toast.success('Stock adjustment applied.')
    router.push(`/adjustments/${result.id}`)
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="adj-warehouse">Warehouse *</Label>
          <Select
            value={form.watch('warehouse_id')}
            onValueChange={(v) => form.setValue('warehouse_id', v)}
          >
            <SelectTrigger id="adj-warehouse">
              <SelectValue placeholder="Select warehouse" />
            </SelectTrigger>
            <SelectContent>
              {warehouses.map((w) => (
                <SelectItem key={w.id} value={w.id}>
                  {w.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {form.formState.errors.warehouse_id && (
            <p className="text-xs text-destructive">
              {form.formState.errors.warehouse_id.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="adj-reason">Reason *</Label>
          <Select
            value={form.watch('reason')}
            onValueChange={(v) => form.setValue('reason', v as AdjustmentReason)}
          >
            <SelectTrigger id="adj-reason">
              <SelectValue placeholder="Select reason" />
            </SelectTrigger>
            <SelectContent>
              {REASONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {REASON_LABEL[r]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="adj-notes">Notes</Label>
        <Textarea
          id="adj-notes"
          {...form.register('notes')}
          rows={2}
          placeholder="Describe the reason for this adjustment"
        />
      </div>

      {/* Line items */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Items to Adjust</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ item_id: '', quantity_change: 0 })}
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
                <th className="text-right p-2 font-medium w-40">
                  Qty Change
                  <span className="ml-1 font-normal text-muted-foreground text-xs">(+/-)</span>
                </th>
                <th className="p-2 w-10" />
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => (
                <tr key={field.id} className="border-b border-border last:border-0">
                  <td className="p-2 pl-3">
                    <Select
                      value={form.watch(`lines.${index}.item_id`)}
                      onValueChange={(v) => form.setValue(`lines.${index}.item_id`, v)}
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
                            {item.unit_abbreviation && (
                              <span className="ml-1 text-muted-foreground">
                                ({item.unit_abbreviation})
                              </span>
                            )}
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
                      step="any"
                      placeholder="0"
                      {...form.register(`lines.${index}.quantity_change`, {
                        valueAsNumber: true,
                      })}
                    />
                    {form.formState.errors.lines?.[index]?.quantity_change && (
                      <p className="text-xs text-destructive mt-0.5">
                        {form.formState.errors.lines[index].quantity_change?.message}
                      </p>
                    )}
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
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground">
          Enter a positive number to increase stock, negative to decrease.
        </p>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Applying…' : 'Apply Adjustment'}
        </Button>
      </div>
    </form>
  )
}
