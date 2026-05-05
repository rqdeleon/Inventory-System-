'use client'
import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useProfile } from '@/lib/auth/client-hooks'
import { createClient } from '@/lib/supabase/client'
import { AppRole } from '@/types'



const ROLE_ABBR: Record<AppRole, string> = {
  admin: 'adm',
  manager: 'mgr',
  staff: 'stf',
  viewer: 'vw',
}

const ROLE_LABEL: Record<AppRole, string> = {
  admin: 'Administrator',
  manager: 'Manager',
  staff: 'Staff',
  viewer: 'Viewer',
}

const ROLE_COLORS: Record<AppRole, string> = {
  admin: 'bg-rose-600 text-white',
  manager: 'bg-amber-500 text-white',
  staff: 'bg-blue-500 text-white',
  viewer: 'bg-slate-400 text-white',
}

export function NavbarAvatar() {
  const { profile, loading } = useProfile()
  const router = useRouter()

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  if (loading) {
    return <div className="h-9 w-9 rounded-full bg-muted animate-pulse" />
  }

  const role = profile?.role ?? 'viewer'
  const abbr = ROLE_ABBR[role]
  const label = ROLE_LABEL[role]
  const colorClass = ROLE_COLORS[role]
  const displayName = profile?.name || profile?.email || 'User'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Avatar className="h-9 w-9 cursor-pointer ring-2 ring-border ring-offset-2 ring-offset-background transition-opacity hover:opacity-80">
          <AvatarFallback className={`${colorClass} text-xs font-bold uppercase`}>
            {abbr}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="end" className="w-52">
        <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
          <p className="font-semibold text-sm text-gray-900">{displayName}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
          {profile?.email && profile.name && (
            <p className="text-xs text-muted-foreground">{profile.email}</p>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleSignOut}
          className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer gap-2"
        >
          <LogOut className="w-4 h-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
