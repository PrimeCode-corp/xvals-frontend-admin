import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'

import { selectUser, useAuthSessionStore, useLogout } from '@/modules/auth'
import {
  needsUnlinkAttention,
  useActiveEvent,
  useEventPermissions,
  useEvents,
} from '@/modules/events'
import { SECURITY_ROUTES, useAccount } from '@/modules/security'
import { type SystemStatus, useSystemStatus } from '@/modules/system'
import { AppIcon, Wordmark } from '@/shared/components/brand'
import { InitialsAvatar } from '@/shared/components/initials-avatar'
import { Button } from '@/shared/components/ui/button'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/shared/components/ui/sidebar'
import { countLabel } from '@/shared/utils/count-label'

import { appSidebarStyles as styles } from '../MainLayout.styles'
import { isNavItemActive, navItemHref, visibleNavGroups } from '../navigation'
import { EventSwitcher } from './EventSwitcher'
import { StatusDot, type StatusLevel } from './StatusDot'

interface ISystemItem {
  label: string
  value: string
  level: StatusLevel
}

function getSystemItems(status: SystemStatus | undefined, apiOnline: boolean): ISystemItem[] {
  const waba = status?.waba
  const correo = status?.correo
  const api: ISystemItem = {
    label: 'API',
    value: apiOnline ? 'En línea' : 'Sin conexión',
    level: apiOnline ? 'ok' : 'off',
  }
  return [
    api,
    {
      label: 'WhatsApp',
      value: !waba?.configured ? 'Sin configurar' : waba.verified ? 'Verificado' : 'Sin verificar',
      level: !waba?.configured ? 'off' : waba.verified ? 'ok' : 'warn',
    },
    {
      label: 'Correo',
      // `sandbox: null` (rol sin detalles del sistema): solo se sabe que está configurado.
      value: !correo?.configured
        ? 'Sin configurar'
        : correo.sandbox == null
          ? 'Configurado'
          : correo.sandbox
            ? 'Sandbox'
            : 'Producción',
      level: !correo?.configured ? 'off' : correo.sandbox ? 'warn' : 'ok',
    },
  ]
}

/** Menú lateral: marca, evento, secciones y estado de los servicios. */
export function AppSidebar() {
  const { pathname } = useLocation()
  const { data: status, apiOnline } = useSystemStatus()
  const { state, toggleSidebar, isMobile, setOpenMobile } = useSidebar()
  const collapsed = state === 'collapsed'
  const guestCount = status?.stats?.total_invitados
  const { mutate: logout, isPending: isLoggingOut } = useLogout()
  // El nombre sale de la cuenta (query, se actualiza al editar Mis datos); mientras carga, de la
  // identidad que guardó el login.
  const sessionUser = useAuthSessionStore(selectUser)
  const { data: account } = useAccount()
  const userName = account?.name || sessionUser?.name || ''
  const { can } = useEventPermissions()
  const { eventId } = useActiveEvent()
  // La carga la dispara `useActiveEvent`, según los permisos
  const { data: events = [] } = useEvents({ enabled: false })
  const requestCount = events.filter(needsUnlinkAttention).length
  const requestLabel = countLabel(
    requestCount,
    'solicitud de desvinculación por atender',
    'solicitudes de desvinculación por atender',
  )
  const closeOnMobile = () => isMobile && setOpenMobile(false)

  return (
    <Sidebar collapsible="icon" className={styles.sidebar} aria-label="Menú principal">
      <SidebarHeader className={styles.header}>
        <Wordmark tone="marfil" className={styles.wordmark} />
        <span className={styles.tagline}>Tus quince, a tu ritmo</span>
        <AppIcon className={styles.appIcon} />
      </SidebarHeader>

      <SidebarContent className={styles.content}>
        <EventSwitcher onNavigate={closeOnMobile} />

        {visibleNavGroups(can, eventId !== null).map((group) => (
          <SidebarGroup key={group.label} className={styles.group}>
            <SidebarGroupLabel className={styles.groupLabel}>{group.label}</SidebarGroupLabel>
            <SidebarMenu className={styles.menu}>
              {group.items.map((item) => {
                const Icon = item.icon
                const active = isNavItemActive(item, pathname)
                return (
                  <SidebarMenuItem key={item.to} className={styles.menuItem}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      className={styles.menuButton}
                      render={
                        <NavLink to={navItemHref(item, eventId)} end onClick={closeOnMobile} />
                      }
                    >
                      <Icon strokeWidth={active ? 2.1 : 1.8} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.showGuestCount && guestCount !== undefined && guestCount !== null && (
                      <SidebarMenuBadge className={styles.menuBadge}>{guestCount}</SidebarMenuBadge>
                    )}
                    {item.showRequestCount && requestCount > 0 && (
                      <SidebarMenuBadge
                        className={styles.menuBadge}
                        role="img"
                        aria-label={requestLabel}
                        title={requestLabel}
                      >
                        {requestCount}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className={styles.footer}>
        <div className={styles.statusList}>
          {getSystemItems(status, apiOnline).map((item) => (
            <div key={item.label} className={styles.statusItem}>
              <StatusDot level={item.level} />
              {item.label}
              <strong className={styles.statusValue}>{item.value}</strong>
            </div>
          ))}
        </div>
        {userName && (
          <NavLink
            to={SECURITY_ROUTES.PAGE}
            className={styles.user}
            title="Seguridad de la cuenta"
            onClick={closeOnMobile}
          >
            <InitialsAvatar name={userName} />
            <span className={styles.userText}>
              <span className={styles.userName}>{userName}</span>
              <span className={styles.userHint}>Seguridad de la cuenta</span>
            </span>
          </NavLink>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={styles.logoutButton}
          onClick={() => logout()}
          disabled={isLoggingOut}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
        >
          <LogOut />
          <span className={styles.collapseLabel}>Cerrar sesión</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={styles.collapseButton}
          onClick={toggleSidebar}
          title={collapsed ? 'Expandir menú' : 'Contraer menú'}
          aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          <span className={styles.collapseLabel}>Contraer menú</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}
