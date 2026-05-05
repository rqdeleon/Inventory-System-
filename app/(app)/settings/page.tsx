import { createClient } from '@/lib/supabase/server'
import { requireRole } from '@/lib/auth/session'
import { SettingsForm, type SettingsRow } from '@/components/inventory/settings/settings-form'
import { Settings } from 'lucide-react'

export default async function SettingsPage() {
  await requireRole(['admin'])
  const supabase = await createClient()

  const { data } = await supabase
    .from('settings')
    .select('id, company_name, company_email, company_address, company_phone, currency, timezone')
    .limit(1)
    .single()

  const settings: SettingsRow = data ?? {
    id: '',
    company_name: 'My Company',
    company_email: null,
    company_address: null,
    company_phone: null,
    currency: 'PHP',
    timezone: 'Asia/Manila',
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Settings className="mt-1 h-5 w-5 text-muted-foreground shrink-0" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your company profile and regional preferences</p>
        </div>
      </div>

      <SettingsForm settings={settings} />
    </div>
  )
}
