import { AppRole } from '@/types'

type Action = 'read' | 'create' | 'update' | 'delete' | 'manage_users' | 'manage_settings'

type Resource =
  | 'items' | 'categories' | 'units' | 'warehouses' | 'contacts'
  | 'purchase_orders' | 'sales_orders' | 'invoices' | 'bills'
  | 'stock_adjustments' | 'reports' | 'users' | 'settings'

const HIERARCHY: Record<AppRole, number> = {
  viewer: 0,
  staff: 1,
  manager: 2,
  admin: 3,
}

const MIN_ROLE: Record<Resource, Record<Action, AppRole>> = {
  items:             { read: 'viewer', create: 'manager', update: 'manager', delete: 'admin',   manage_users: 'admin', manage_settings: 'admin' },
  categories:        { read: 'viewer', create: 'manager', update: 'manager', delete: 'admin',   manage_users: 'admin', manage_settings: 'admin' },
  units:             { read: 'viewer', create: 'manager', update: 'manager', delete: 'admin',   manage_users: 'admin', manage_settings: 'admin' },
  warehouses:        { read: 'viewer', create: 'manager', update: 'manager', delete: 'admin',   manage_users: 'admin', manage_settings: 'admin' },
  contacts:          { read: 'viewer', create: 'manager', update: 'manager', delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  purchase_orders:   { read: 'viewer', create: 'staff',   update: 'staff',   delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  sales_orders:      { read: 'viewer', create: 'staff',   update: 'staff',   delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  invoices:          { read: 'viewer', create: 'staff',   update: 'staff',   delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  bills:             { read: 'viewer', create: 'staff',   update: 'staff',   delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  stock_adjustments: { read: 'viewer', create: 'staff',   update: 'staff',   delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  reports:           { read: 'viewer', create: 'staff',   update: 'staff',   delete: 'manager', manage_users: 'admin', manage_settings: 'admin' },
  users:             { read: 'admin',  create: 'admin',   update: 'admin',   delete: 'admin',   manage_users: 'admin', manage_settings: 'admin' },
  settings:          { read: 'admin',  create: 'admin',   update: 'admin',   delete: 'admin',   manage_users: 'admin', manage_settings: 'admin' },
}

export function createPermissionChecker(role: AppRole, userId: string) {
  const level = HIERARCHY[role]
  return {
    can: (action: Action, resource: Resource): boolean =>
      level >= HIERARCHY[MIN_ROLE[resource][action]],
    isAdmin: () => role === 'admin',
    isManagerOrAbove: () => level >= HIERARCHY.manager,
    isStaffOrAbove: () => level >= HIERARCHY.staff,
    userId,
    role,
  }
}
