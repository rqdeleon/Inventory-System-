// ─── Role (must match app_role Postgres enum) ────────────────────────────────
export type AppRole = 'admin' | 'manager' | 'staff' | 'viewer'

// ─── Profile (matches public.profiles table) ─────────────────────────────────
export type ProfileRow = {
  id: string
  email: string
  name: string | null
  role: AppRole
  avatar_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}
