import {
  Armchair,
  BookOpen,
  CalendarHeart,
  DoorOpen,
  Globe,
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
import { EVENTS_ROUTES, eventPath, eventSection, type PanelCapability } from '@/modules/events'
import { INTEGRATIONS_ROUTES } from '@/modules/integrations'
import { PARTICIPANTS_ROUTES } from '@/modules/participants'
import { SEATING_ROUTES } from '@/modules/seating'
import { SECURITY_ROUTES } from '@/modules/security'
import { SETTINGS_ROUTES } from '@/modules/settings'

export interface INavItem {
  /** Ruta de la página o, con `inEvent`, de la sección dentro del evento. */
  to: string
  /** Sección de un evento: su enlace lleva el evento activo. */
  inEvent?: boolean
  label: string
  icon: LucideIcon
  /** Capacidad que exige la ruta (la misma que su `RequirePermission`). */
  capability: PanelCapability
  /** Muestra el total de invitados junto al ítem. */
  showGuestCount?: boolean
  /** Muestra cuántos quinceaños tienen una solicitud de desvinculación por atender. */
  showRequestCount?: boolean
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
        to: EVENTS_ROUTES.LIST,
        label: 'Quinceaños',
        icon: CalendarHeart,
        capability: 'events.view',
        showRequestCount: true,
      },
      {
        to: DASHBOARD_ROUTES.HOME,
        label: 'Resumen',
        icon: LayoutDashboard,
        capability: 'dashboard.view',
        inEvent: true,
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
        inEvent: true,
        showGuestCount: true,
      },
      {
        to: SEATING_ROUTES.PAGE,
        label: 'Mesas',
        icon: Armchair,
        capability: 'seating.view',
        inEvent: true,
      },
      {
        to: ATTENDANCE_ROUTES.PAGE,
        label: 'Asistencia',
        icon: DoorOpen,
        capability: 'attendance.view',
        inEvent: true,
      },
      {
        to: CHAT_ROUTES.PAGE,
        label: 'Chat con invitados',
        icon: MessagesSquare,
        capability: 'chat.use',
        inEvent: true,
      },
    ],
  },
  {
    label: 'Comunicación',
    items: [
      {
        to: DELIVERIES_ROUTES.PAGE,
        label: 'Envíos',
        icon: Send,
        capability: 'deliveries.view',
        inEvent: true,
      },
      {
        to: EVENTS_ROUTES.WEB_INVITATION,
        label: 'Invitación web',
        icon: Globe,
        capability: 'web-invitation.view',
        inEvent: true,
      },
    ],
  },
  {
    label: 'Configuración',
    items: [
      {
        to: SETTINGS_ROUTES.PAGE,
        label: 'Ajustes',
        icon: Settings,
        capability: 'settings.manage',
        inEvent: true,
      },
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

/**
 * Grupos con solo los ítems que el rol puede abrir; los grupos vacíos no se muestran. Sin evento
 * activo, tampoco las secciones de un evento.
 */
export function visibleNavGroups(
  can: (capability: PanelCapability) => boolean,
  hasEvent: boolean,
): INavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.capability) && (hasEvent || !item.inEvent)),
  })).filter((group) => group.items.length > 0)
}

/** Enlace del ítem: las secciones, dentro del evento activo. */
export const navItemHref = (item: INavItem, eventId: number | null): string =>
  item.inEvent && eventId !== null ? eventPath(eventId, item.to) : item.to

/** El resumen y la lista de quinceaños solo están activos en su ruta; el resto, también debajo. */
export function isNavItemActive(item: INavItem, pathname: string): boolean {
  const section = eventSection(pathname)
  // Una sección solo coincide dentro de un evento, y una página global, solo fuera
  if (Boolean(item.inEvent) !== (section !== null)) return false
  const current = section ?? pathname
  return current === item.to || (item.to !== '/' && current.startsWith(`${item.to}/`))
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
