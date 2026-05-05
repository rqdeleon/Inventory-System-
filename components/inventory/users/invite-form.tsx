'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { inviteUser } from '@/lib/actions/users'

const Schema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required').max(200).optional().or(z.literal('')),
})

type FormValues = z.infer<typeof Schema>

export function InviteForm() {
  const router = useRouter()
  const form = useForm<FormValues>({
    resolver: zodResolver(Schema),
    defaultValues: { email: '', name: '' },
  })

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = form

  async function onSubmit(values: FormValues) {
    const result = await inviteUser(values)
    if ('error' in result) {
      toast.error(result.error)
    } else {
      toast.success(`Invitation sent to ${values.email}.`)
      reset()
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invite Details</CardTitle>
          <CardDescription>
            The invitee will receive an email with a link to set their password. They start with the
            <strong> Viewer</strong> role — you can update it once they accept.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">
              Email Address <span className="text-destructive">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              {...register('email')}
              placeholder="colleague@company.com"
              autoFocus
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              {...register('name')}
              placeholder="Jane Smith"
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Sending…' : 'Send Invitation'}
        </Button>
        <Button type="button" variant="ghost" onClick={() => router.push('/users')}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
