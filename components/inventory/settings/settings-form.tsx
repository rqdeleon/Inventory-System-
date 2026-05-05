'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { updateSettings } from '@/lib/actions/settings'

const Schema = z.object({
  company_name: z.string().min(1, 'Company name is required').max(200),
  company_email: z.string().email('Invalid email').max(200).optional().or(z.literal('')),
  company_address: z.string().max(500).optional(),
  company_phone: z.string().max(50).optional(),
  currency: z.string().min(1).max(10),
  timezone: z.string().min(1).max(100),
})

type FormValues = z.infer<typeof Schema>

export type SettingsRow = {
  id: string
  company_name: string
  company_email: string | null
  company_address: string | null
  company_phone: string | null
  currency: string
  timezone: string
}

const CURRENCIES = [
  { value: 'PHP', label: 'PHP — Philippine Peso' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
  { value: 'JPY', label: 'JPY — Japanese Yen' },
  { value: 'SGD', label: 'SGD — Singapore Dollar' },
  { value: 'AUD', label: 'AUD — Australian Dollar' },
  { value: 'CAD', label: 'CAD — Canadian Dollar' },
]

const TIMEZONES = [
  { value: 'Asia/Manila', label: 'Asia/Manila (PHT, UTC+8)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT, UTC+8)' },
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB, UTC+7)' },
  { value: 'Asia/Bangkok', label: 'Asia/Bangkok (ICT, UTC+7)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST, UTC+9)' },
  { value: 'Asia/Shanghai', label: 'Asia/Shanghai (CST, UTC+8)' },
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'America/New_York (EST/EDT)' },
  { value: 'America/Chicago', label: 'America/Chicago (CST/CDT)' },
  { value: 'America/Denver', label: 'America/Denver (MST/MDT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST/PDT)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Europe/Paris (CET/CEST)' },
]

interface Props {
  settings: SettingsRow
}

export function SettingsForm({ settings }: Props) {
  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: {
      company_name: settings.company_name,
      company_email: settings.company_email ?? '',
      company_address: settings.company_address ?? '',
      company_phone: settings.company_phone ?? '',
      currency: settings.currency,
      timezone: settings.timezone,
    },
  })

  const { register, handleSubmit, formState: { errors, isSubmitting }, setValue, watch } = form

  async function onSubmit(values: FormValues) {
    const result = await updateSettings(values)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success('Settings saved.')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Company Information</CardTitle>
          <CardDescription>Basic details shown on invoices and bills</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="company_name">Company Name <span className="text-destructive">*</span></Label>
            <Input
              id="company_name"
              {...register('company_name')}
              placeholder="My Company"
            />
            {errors.company_name && (
              <p className="text-xs text-destructive">{errors.company_name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="company_email">Email</Label>
              <Input
                id="company_email"
                type="email"
                {...register('company_email')}
                placeholder="contact@company.com"
              />
              {errors.company_email && (
                <p className="text-xs text-destructive">{errors.company_email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company_phone">Phone</Label>
              <Input
                id="company_phone"
                {...register('company_phone')}
                placeholder="+63 2 8123 4567"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="company_address">Address</Label>
            <Textarea
              id="company_address"
              {...register('company_address')}
              placeholder="123 Main St, City, Country"
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Regional Settings</CardTitle>
          <CardDescription>Currency and timezone used across the application</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select
                value={watch('currency')}
                onValueChange={(v) => setValue('currency', v, { shouldDirty: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select currency" />
                </SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Timezone</Label>
              <Select
                value={watch('timezone')}
                onValueChange={(v) => setValue('timezone', v, { shouldDirty: true })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent>
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save Settings'}
        </Button>
      </div>
    </form>
  )
}
