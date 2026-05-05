'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createItem, updateItem } from '@/lib/actions/items'

const Schema = z.object({
  sku: z.string().min(1, 'SKU is required'),
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  category_id: z.string().optional(),
  unit_id: z.string().optional(),
  cost_price: z.number().min(0, 'Must be ≥ 0'),
  selling_price: z.number().min(0, 'Must be ≥ 0'),
  reorder_point: z.number().min(0, 'Must be ≥ 0'),
  is_active: z.boolean(),
  image_url: z.string().optional(),
})

type FormValues = z.infer<typeof Schema>

type Category = { id: string; name: string }
type Unit = { id: string; name: string; abbreviation: string }

interface ItemFormProps {
  categories: Category[]
  units: Unit[]
  defaultValues?: Partial<FormValues> & { id?: string }
}

export function ItemForm({ categories, units, defaultValues }: ItemFormProps) {
  const router = useRouter()
  const isEdit = !!defaultValues?.id

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: {
      sku: defaultValues?.sku ?? '',
      name: defaultValues?.name ?? '',
      description: defaultValues?.description ?? '',
      category_id: defaultValues?.category_id ?? '',
      unit_id: defaultValues?.unit_id ?? '',
      cost_price: defaultValues?.cost_price ?? 0,
      selling_price: defaultValues?.selling_price ?? 0,
      reorder_point: defaultValues?.reorder_point ?? 0,
      is_active: defaultValues?.is_active ?? true,
      image_url: defaultValues?.image_url ?? '',
    },
  })

  async function onSubmit(values: FormValues) {
    const result = isEdit
      ? await updateItem(defaultValues!.id!, values)
      : await createItem(values)

    if ('error' in result) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Item updated.' : 'Item created.')
    router.push('/items')
    router.refresh()
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="item-sku">SKU *</Label>
            <Input id="item-sku" {...form.register('sku')} placeholder="e.g. ITEM-001" />
            {form.formState.errors.sku && (
              <p className="text-xs text-destructive">{form.formState.errors.sku.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-name">Name *</Label>
            <Input id="item-name" {...form.register('name')} placeholder="Item name" />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="item-desc">Description</Label>
            <Textarea
              id="item-desc"
              {...form.register('description')}
              placeholder="Optional description"
              rows={3}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-category">Category</Label>
            <Select
              value={form.watch('category_id') ?? ''}
              onValueChange={(v) => form.setValue('category_id', v === 'none' ? '' : v)}
            >
              <SelectTrigger id="item-category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— None —</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-unit">Unit of Measure</Label>
            <Select
              value={form.watch('unit_id') ?? ''}
              onValueChange={(v) => form.setValue('unit_id', v === 'none' ? '' : v)}
            >
              <SelectTrigger id="item-unit">
                <SelectValue placeholder="Select unit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— None —</SelectItem>
                {units.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name} ({u.abbreviation})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pricing & Stock</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="item-cost">Cost Price *</Label>
            <Input
              id="item-cost"
              type="number"
              step="0.0001"
              min="0"
              {...form.register('cost_price', { valueAsNumber: true })}
            />
            {form.formState.errors.cost_price && (
              <p className="text-xs text-destructive">{form.formState.errors.cost_price.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-price">Selling Price *</Label>
            <Input
              id="item-price"
              type="number"
              step="0.0001"
              min="0"
              {...form.register('selling_price', { valueAsNumber: true })}
            />
            {form.formState.errors.selling_price && (
              <p className="text-xs text-destructive">{form.formState.errors.selling_price.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-reorder">Reorder Point</Label>
            <Input
              id="item-reorder"
              type="number"
              step="0.0001"
              min="0"
              {...form.register('reorder_point', { valueAsNumber: true })}
            />
            {form.formState.errors.reorder_point && (
              <p className="text-xs text-destructive">{form.formState.errors.reorder_point.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Additional</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="item-image">Image URL</Label>
            <Input
              id="item-image"
              {...form.register('image_url')}
              placeholder="https://…"
              type="url"
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="item-active"
              checked={form.watch('is_active')}
              onCheckedChange={(v) => form.setValue('is_active', !!v)}
            />
            <Label htmlFor="item-active" className="cursor-pointer">
              Active (visible in orders and reports)
            </Label>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Item'}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
