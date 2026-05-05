'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { createWarehouse, updateWarehouse } from '@/lib/actions/warehouses'
import type { WarehouseRow } from './columns'

const Schema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().optional(),
  is_default: z.boolean(),
  is_active: z.boolean(),
})

type FormValues = z.infer<typeof Schema>

interface WarehouseFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultValues?: WarehouseRow
}

export function WarehouseFormDialog({ open, onOpenChange, defaultValues }: WarehouseFormDialogProps) {
  const router = useRouter()
  const isEdit = !!defaultValues

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: { name: '', address: '', is_default: false, is_active: true },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: defaultValues?.name ?? '',
        address: defaultValues?.address ?? '',
        is_default: defaultValues?.is_default ?? false,
        is_active: defaultValues?.is_active ?? true,
      })
    }
  }, [open, defaultValues, form])

  async function onSubmit(values: FormValues) {
    const result = isEdit
      ? await updateWarehouse(defaultValues!.id, values)
      : await createWarehouse(values)

    if ('error' in result) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Warehouse updated.' : 'Warehouse created.')
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Warehouse' : 'New Warehouse'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wh-name">Name *</Label>
            <Input id="wh-name" {...form.register('name')} placeholder="e.g. Main Warehouse" />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wh-address">Address</Label>
            <Textarea
              id="wh-address"
              {...form.register('address')}
              placeholder="Street, City, ZIP"
              rows={2}
            />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Checkbox
                id="wh-default"
                checked={form.watch('is_default')}
                onCheckedChange={(v) => form.setValue('is_default', !!v)}
              />
              <Label htmlFor="wh-default" className="cursor-pointer">
                Set as default warehouse
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="wh-active"
                checked={form.watch('is_active')}
                onCheckedChange={(v) => form.setValue('is_active', !!v)}
              />
              <Label htmlFor="wh-active" className="cursor-pointer">
                Active
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
