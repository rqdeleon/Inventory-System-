import {
  LayoutDashboard,
  Package,
  Tags,
  Warehouse,
  Users,
  ShoppingCart,
  TrendingUp,
  FileText,
  Receipt,
  BarChart3,
  Settings,
  UserCog,
  ArrowLeftRight,
  LucideIcon,
} from 'lucide-react'
import { AppRole } from '@/types'

type Submenu = {
  href: string
  label: string
  active: boolean
}

type Menu = {
  href: string
  label: string
  active: boolean
  icon: LucideIcon
  submenus: Submenu[]
}

type Group = {
  groupLabel: string
  menus: Menu[]
}

export function getMenuList(pathname: string, role: AppRole | null): Group[] {
  const isAdmin = role === 'admin'
  const isManagerOrAbove = role === 'admin' || role === 'manager'

  const groups: Group[] = [
    {
      groupLabel: '',
      menus: [
        {
          href: '/dashboard',
          label: 'Dashboard',
          active: pathname === '/dashboard',
          icon: LayoutDashboard,
          submenus: [],
        },
      ],
    },
    {
      groupLabel: 'Inventory',
      menus: [
        {
          href: '/items',
          label: 'Items',
          active: pathname.startsWith('/items'),
          icon: Package,
          submenus: [],
        },
        {
          href: '/categories',
          label: 'Categories',
          active: pathname.startsWith('/categories'),
          icon: Tags,
          submenus: [],
        },
        {
          href: '/warehouses',
          label: 'Warehouses',
          active: pathname.startsWith('/warehouses'),
          icon: Warehouse,
          submenus: [],
        },
        {
          href: '/adjustments',
          label: 'Adjustments',
          active: pathname.startsWith('/adjustments'),
          icon: ArrowLeftRight,
          submenus: [],
        },
      ],
    },
    {
      groupLabel: 'Contacts',
      menus: [
        {
          href: '/contacts',
          label: 'Contacts',
          active: pathname.startsWith('/contacts'),
          icon: Users,
          submenus: [
            {
              href: '/contacts?type=customer',
              label: 'Customers',
              active: pathname === '/contacts' && false,
            },
            {
              href: '/contacts?type=vendor',
              label: 'Vendors',
              active: pathname === '/contacts' && false,
            },
          ],
        },
      ],
    },
    {
      groupLabel: 'Purchasing',
      menus: [
        {
          href: '/purchases',
          label: 'Purchase Orders',
          active: pathname.startsWith('/purchases'),
          icon: ShoppingCart,
          submenus: [],
        },
        {
          href: '/bills',
          label: 'Bills',
          active: pathname.startsWith('/bills'),
          icon: Receipt,
          submenus: [],
        },
      ],
    },
    {
      groupLabel: 'Sales',
      menus: [
        {
          href: '/sales',
          label: 'Sales Orders',
          active: pathname.startsWith('/sales'),
          icon: TrendingUp,
          submenus: [],
        },
        {
          href: '/invoices',
          label: 'Invoices',
          active: pathname.startsWith('/invoices'),
          icon: FileText,
          submenus: [],
        },
      ],
    },
    {
      groupLabel: 'Reports',
      menus: [
        {
          href: '/reports',
          label: 'Reports',
          active: pathname.startsWith('/reports'),
          icon: BarChart3,
          submenus: [
            {
              href: '/reports/stock-summary',
              label: 'Stock Summary',
              active: pathname === '/reports/stock-summary',
            },
            {
              href: '/reports/low-stock',
              label: 'Low Stock',
              active: pathname === '/reports/low-stock',
            },
            {
              href: '/reports/stock-movement',
              label: 'Stock Movement',
              active: pathname === '/reports/stock-movement',
            },
          ],
        },
      ],
    },
  ]

  if (isManagerOrAbove) {
    const configMenus: Menu[] = []

    if (isAdmin) {
      configMenus.push(
        {
          href: '/settings',
          label: 'Settings',
          active: pathname.startsWith('/settings'),
          icon: Settings,
          submenus: [],
        },
        {
          href: '/users',
          label: 'Users',
          active: pathname.startsWith('/users'),
          icon: UserCog,
          submenus: [],
        },
      )
    }

    if (configMenus.length > 0) {
      groups.push({
        groupLabel: 'Configuration',
        menus: configMenus,
      })
    }
  }

  return groups
}
