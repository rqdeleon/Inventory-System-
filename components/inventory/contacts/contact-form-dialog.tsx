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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { createContact, updateContact } from '@/lib/actions/contacts'
import type { ContactRow } from './columns'

const Schema = z.object({
  type: z.enum(['customer', 'vendor', 'both']),
  name: z.string().min(1, 'Name is required'),
  company_name: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  is_active: z.boolean(),
})

type FormValues = z.infer<typeof Schema>

interface ContactFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultValues?: ContactRow
  defaultType?: 'customer' | 'vendor'
}

export function ContactFormDialog({
  open,
  onOpenChange,
  defaultValues,
  defaultType,
}: ContactFormDialogProps) {
  const router = useRouter()
  const isEdit = !!defaultValues

  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: {
      type: defaultType ?? 'customer',
      name: '',
      company_name: '',
      email: '',
      phone: '',
      address: '',
      notes: '',
      is_active: true,
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        type: defaultValues?.type ?? defaultType ?? 'customer',
        name: defaultValues?.name ?? '',
        company_name: defaultValues?.company_name ?? '',
        email: defaultValues?.email ?? '',
        phone: defaultValues?.phone ?? '',
        address: defaultValues?.address ?? '',
        notes: defaultValues?.notes ?? '',
        is_active: defaultValues?.is_active ?? true,
      })
    }
  }, [open, defaultValues, defaultType, form])

  async function onSubmit(values: FormValues) {
    const result = isEdit
      ? await updateContact(defaultValues!.id, values)
      : await createContact(values)

    if ('error' in result) {
      toast.error(result.error)
      return
    }

    toast.success(isEdit ? 'Contact updated.' : 'Contact created.')
    onOpenChange(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Contact' : 'New Contact'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contact-type">Type *</Label>
              <Select
                value={form.watch('type')}
                onValueChange={(v) => form.setValue('type', v as FormValues['type'])}
              >
                <SelectTrigger id="contact-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="customer">Customer</SelectItem>
                  <SelectItem value="vendor">Vendor</SelectItem>
                  <SelectItem value="both">Both</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-name">Name *</Label>
              <Input id="contact-name" {...form.register('name')} placeholder="Full name" />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-company">Company</Label>
              <Input
                id="contact-company"
                {...form.register('company_name')}
                placeholder="Company name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contact-email">Email</Label>
              <Input
                id="contact-email"
                type="email"
                {...form.register('email')}
                placeholder="email@example.com"
              />
              {form.formState.errors.email && (
                <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="contact-phone">Phone</Label>
              <Input
                id="contact-phone"
                type="tel"
                {...form.register('phone')}
                placeholder="+1 555 000 0000"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-address">Address</Label>
            <Textarea
              id="contact-address"
              {...form.register('address')}
              placeholder="Street, City, ZIP"
              rows={2}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contact-notes">Notes</Label>
            <Textarea
              id="contact-notes"
              {...form.register('notes')}
              placeholder="Internal notes"
              rows={2}
            />
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="contact-active"
              checked={form.watch('is_active')}
              onCheckedChange={(v) => form.setValue('is_active', !!v)}
            />
            <Label htmlFor="contact-active" className="cursor-pointer">
              Active
            </Label>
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
