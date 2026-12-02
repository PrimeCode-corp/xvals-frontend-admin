import {
  BookOpen,
  LayoutDashboard,
  type LucideIcon,
  MessagesSquare,
  Plug,
  Send,
  Settings,
  Users,
} from 'lucide-react'

import { API_REFERENCE_ROUTES } from '@/modules/api-reference'
import { CHAT_ROUTES } from '@/modules/chat'
import { DASHBOARD_ROUTES } from '@/modules/dashboard'
import { DELIVERIES_ROUTES } from '@/modules/deliveries'
import { INTEGRATIONS_ROUTES } from '@/modules/integrations'
import { PARTICIPANTS_ROUTES } from '@/modules/participants'
import { SETTINGS_ROUTES } from '@/modules/settings'

export interface INavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Muestra el total de invitados junto al ítem. */
  showGuestCount?: boolean
}

export interface INavGroup {
  label: string
  items: INavItem[]
}

/** Secciones del panel, agrupadas como en el menú lateral. */
export const NAV_GROUPS: INavGroup[] = [
  {
    label: 'General',
    items: [{ to: DASHBOARD_ROUTES.HOME, label: 'Resumen', icon: LayoutDashboard }],
  },
  {
    label: 'Invitados',
    items: [
      { to: PARTICIPANTS_ROUTES.LIST, label: 'Participantes', icon: Users, showGuestCount: true },
      { to: CHAT_ROUTES.PAGE, label: 'Chat con invitados', icon: MessagesSquare },
    ],
  },
  {
    label: 'Comunicación',
    items: [{ to: DELIVERIES_ROUTES.PAGE, label: 'Envíos', icon: Send }],
  },
  {
    label: 'Configuración',
    items: [
      { to: SETTINGS_ROUTES.PAGE, label: 'Ajustes', icon: Settings },
      { to: INTEGRATIONS_ROUTES.PAGE, label: 'Integraciones', icon: Plug },
      { to: API_REFERENCE_ROUTES.PAGE, label: 'Referencia API', icon: BookOpen },
    ],
  },
]

/** El inicio solo está activo en `/`; el resto también en sus subrutas. */
export function isNavItemActive(item: INavItem, pathname: string): boolean {
  if (item.to === '/') return pathname === '/'
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}

/** Grupo e ítem de la ruta actual (para la miga de pan). */
export function findCurrentNav(pathname: string): { group: string; item: INavItem } | null {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => isNavItemActive(i, pathname))
    if (item) return { group: group.label, item }
  }
  return null
}

/** Datos del evento que se muestran en el menú. */
export const EVENT_INFO = {
  name: 'XV de Amanda',
  date: '21 de diciembre, 2026',
} as const

const SIDEBAR_COOKIE = 'sidebar_state'

/** El componente `Sidebar` guarda su estado en una cookie; se lee para abrirlo igual que se dejó. */
export function readSidebarOpen(): boolean {
  const match = document.cookie.match(new RegExp(`(?:^|; )${SIDEBAR_COOKIE}=(true|false)`))
  return match ? match[1] === 'true' : true
}
