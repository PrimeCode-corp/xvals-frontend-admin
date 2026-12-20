import {
  Armchair,
  BookOpen,
  DoorOpen,
  LayoutDashboard,
  type LucideIcon,
  MessagesSquare,
  Plug,
  Send,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react'

import { API_REFERENCE_ROUTES } from '@/modules/api-reference'
import { ATTENDANCE_ROUTES } from '@/modules/attendance'
import { CHAT_ROUTES } from '@/modules/chat'
import { DASHBOARD_ROUTES } from '@/modules/dashboard'
import { DELIVERIES_ROUTES } from '@/modules/deliveries'
import { INTEGRATIONS_ROUTES } from '@/modules/integrations'
import { PARTICIPANTS_ROUTES } from '@/modules/participants'
import { SEATING_ROUTES } from '@/modules/seating'
import { SECURITY_ROUTES } from '@/modules/security'
import { SETTINGS_ROUTES } from '@/modules/settings'
import type { Capability } from '@/shared/permissions'

export interface INavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Capacidad que exige la ruta (la misma que su `RequirePermission`). */
  capability: Capability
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
    items: [
      {
        to: DASHBOARD_ROUTES.HOME,
        label: 'Resumen',
        icon: LayoutDashboard,
        capability: 'dashboard.view',
      },
    ],
  },
  {
    label: 'Invitados',
    items: [
      {
        to: PARTICIPANTS_ROUTES.LIST,
        label: 'Participantes',
        icon: Users,
        capability: 'participants.view',
        showGuestCount: true,
      },
      { to: SEATING_ROUTES.PAGE, label: 'Mesas', icon: Armchair, capability: 'seating.view' },
      {
        to: ATTENDANCE_ROUTES.PAGE,
        label: 'Asistencia',
        icon: DoorOpen,
        capability: 'attendance.view',
      },
      {
        to: CHAT_ROUTES.PAGE,
        label: 'Chat con invitados',
        icon: MessagesSquare,
        capability: 'chat.use',
      },
    ],
  },
  {
    label: 'Comunicación',
    items: [
      { to: DELIVERIES_ROUTES.PAGE, label: 'Envíos', icon: Send, capability: 'deliveries.view' },
    ],
  },
  {
    label: 'Configuración',
    items: [
      { to: SETTINGS_ROUTES.PAGE, label: 'Ajustes', icon: Settings, capability: 'settings.manage' },
      {
        to: INTEGRATIONS_ROUTES.PAGE,
        label: 'Integraciones',
        icon: Plug,
        capability: 'integrations.manage',
      },
      {
        to: SECURITY_ROUTES.PAGE,
        label: 'Seguridad',
        icon: ShieldCheck,
        capability: 'account.manage',
      },
      {
        to: API_REFERENCE_ROUTES.PAGE,
        label: 'Referencia API',
        icon: BookOpen,
        capability: 'api-reference.view',
      },
    ],
  },
]

/** Grupos con solo los ítems que el rol puede abrir; los grupos vacíos no se muestran. */
export function visibleNavGroups(can: (capability: Capability) => boolean): INavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.capability)),
  })).filter((group) => group.items.length > 0)
}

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

const SIDEBAR_COOKIE = 'sidebar_state'

/** El componente `Sidebar` guarda su estado en una cookie; se lee para abrirlo igual que se dejó. */
export function readSidebarOpen(): boolean {
  const match = document.cookie.match(new RegExp(`(?:^|; )${SIDEBAR_COOKIE}=(true|false)`))
  return match ? match[1] === 'true' : true
}
