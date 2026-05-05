import { requireRole } from '@/lib/auth/session'
import { InviteForm } from '@/components/inventory/users/invite-form'
import { Mail } from 'lucide-react'

export default async function InviteUserPage() {
  await requireRole(['admin'])

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Mail className="mt-1 h-5 w-5 text-muted-foreground shrink-0" />
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invite User</h1>
          <p className="text-sm text-muted-foreground">
            Send an email invitation to add a new team member
          </p>
        </div>
      </div>

      <InviteForm />
    </div>
  )
}
