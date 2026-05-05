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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createCategory, updateCategory } from '@/lib/actions/categories'
import type { CategoryRow } from './columns'

const Schema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  parent_id: z.string().optional(),
})

type FormValues = z.infer<typeof Schema>

interface CategoryFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultValues?: CategoryRow
  allCategories: CategoryRow[]
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  defaultValues,
  allCategories,
}: CategoryFormDialogProps) {
  const router = useRouter()
  const isEdit = !!defaultValues

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: {
      name: '',
      description: '',
      parent_id: '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        name: defaultValues?.name ?? '',
        description: defaultValues?.description ?? '',
        parent_id: defaultValues?.parent_id ?? '',
      })
    }
  }, [open, defaultValues, form])

  async function onSubmit(values: FormValues) {
    const payload = {
      ...values,
      parent_id: values.parent_id || null,
    }

    const result = isEdit
      ? await updateCategory(defaultValues!.id, payload)
      : await createCategory(payload)

    if ('error' in result) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Category updated.' : 'Category created.')
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Category' : 'New Category'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Name *</Label>
            <Input id="cat-name" {...form.register('name')} placeholder="e.g. Electronics" />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-parent">Parent Category</Label>
            <Select
              value={form.watch('parent_id') ?? ''}
              onValueChange={(v) => form.setValue('parent_id', v === 'none' ? '' : v)}
            >
              <SelectTrigger id="cat-parent">
                <SelectValue placeholder="None (top-level)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None (top-level)</SelectItem>
                {allCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-desc">Description</Label>
            <Textarea
              id="cat-desc"
              {...form.register('description')}
              placeholder="Optional description"
              rows={3}
            />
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
