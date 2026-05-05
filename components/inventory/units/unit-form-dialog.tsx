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
import { createUnit, updateUnit } from '@/lib/actions/units'
import type { UnitRow } from './columns'

const Schema = z.object({
  name: z.string().min(1, 'Name is required'),
  abbreviation: z.string().min(1, 'Abbreviation is required'),
})

type FormValues = z.infer<typeof Schema>

interface UnitFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultValues?: UnitRow
}

export function UnitFormDialog({ open, onOpenChange, defaultValues }: UnitFormDialogProps) {
  const router = useRouter()
  const isEdit = !!defaultValues

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: { name: '', abbreviation: '' },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: defaultValues?.name ?? '',
        abbreviation: defaultValues?.abbreviation ?? '',
      })
    }
  }, [open, defaultValues, form])

  async function onSubmit(values: FormValues) {
    const result = isEdit
      ? await updateUnit(defaultValues!.id, values)
      : await createUnit(values)

    if ('error' in result) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Unit updated.' : 'Unit created.')
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Unit' : 'New Unit'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="unit-name">Name *</Label>
            <Input id="unit-name" {...form.register('name')} placeholder="e.g. Kilogram" />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit-abbr">Abbreviation *</Label>
            <Input id="unit-abbr" {...form.register('abbreviation')} placeholder="e.g. kg" />
            {form.formState.errors.abbreviation && (
              <p className="text-xs text-destructive">{form.formState.errors.abbreviation.message}</p>
            )}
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
