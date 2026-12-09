import { CalendarHeart, LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'

import { selectUser, useAuthSessionStore, useLogout } from '@/modules/auth'
import { SECURITY_ROUTES, useAccount, usePermissions } from '@/modules/security'
import { eventTitle, useEventInfo } from '@/modules/settings'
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

import { appSidebarStyles as styles } from '../MainLayout.styles'
import { isNavItemActive, visibleNavGroups } from '../navigation'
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
      // `sandbox: null` (rol cliente): solo se sabe que está configurado.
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
  const { can } = usePermissions()
  const event = useEventInfo()

  return (
    <Sidebar collapsible="icon" className={styles.sidebar} aria-label="Menú principal">
      <SidebarHeader className={styles.header}>
        <Wordmark tone="marfil" className={styles.wordmark} />
        <span className={styles.tagline}>Tus quince, a tu ritmo</span>
        <AppIcon className={styles.appIcon} />
      </SidebarHeader>

      <SidebarContent className={styles.content}>
        <div className={styles.event}>
          <div className={styles.eventIcon}>
            <CalendarHeart />
          </div>
          <div>
            <span className={styles.eventName}>{eventTitle(event.firstName)}</span>
            {/* Sin fecha (evento sin fecha o configuración cargando): la línea no se muestra */}
            {event.date && <span className={styles.eventDate}>{event.date}</span>}
          </div>
        </div>

        {visibleNavGroups(can).map((group) => (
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
                        <NavLink
                          to={item.to}
                          end={item.to === '/'}
                          onClick={() => isMobile && setOpenMobile(false)}
                        />
                      }
                    >
                      <Icon strokeWidth={active ? 2.1 : 1.8} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.showGuestCount && guestCount !== undefined && guestCount !== null && (
                      <SidebarMenuBadge className={styles.menuBadge}>{guestCount}</SidebarMenuBadge>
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
            onClick={() => isMobile && setOpenMobile(false)}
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
