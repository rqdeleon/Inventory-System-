'use server'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function signIn(data: { email: string; password: string }) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: data.email,
    password: data.password,
  })
  if (error) return { error: error.message }
  redirect('/dashboard')
}

export async function signUp(data: { email: string; password: string; fullName?: string }) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: { full_name: data.fullName ?? '' },
    },
  })
  if (error) return { error: error.message }
  redirect('/auth/sign-up-success')
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/auth/login')
}

export async function resetPassword(data: { email: string }) {
  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/auth/update-password`,
  })
  if (error) return { error: error.message }
  return { success: true }
}

export async function updatePassword(data: { password: string }) {
  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password: data.password })
  if (error) return { error: error.message }
  redirect('/dashboard')
}
