import { CalendarHeart, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'

import { type SystemStatus, useSystemStatus } from '@/modules/system'
import { AppIcon, Wordmark } from '@/shared/components/brand'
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
import { EVENT_INFO, isNavItemActive, NAV_GROUPS } from '../navigation'
import { StatusDot, type StatusLevel } from './StatusDot'

interface ISystemItem {
  label: string
  value: string
  level: StatusLevel
}

function getSystemItems(status: SystemStatus | undefined, apiOnline: boolean): ISystemItem[] {
  const waba = status?.waba
  const correo = status?.correo
  return [
    {
      label: 'API',
      value: apiOnline ? 'En línea' : 'Sin conexión',
      level: apiOnline ? 'ok' : 'off',
    },
    {
      label: 'WhatsApp',
      value: !waba?.configured ? 'Sin configurar' : waba.verified ? 'Verificado' : 'Sin verificar',
      level: !waba?.configured ? 'off' : waba.verified ? 'ok' : 'warn',
    },
    {
      label: 'Correo',
      value: !correo?.configured ? 'Sin configurar' : correo.sandbox ? 'Sandbox' : 'Producción',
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
            <span className={styles.eventName}>{EVENT_INFO.name}</span>
            <span className={styles.eventDate}>{EVENT_INFO.date}</span>
          </div>
        </div>

        {NAV_GROUPS.map((group) => (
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
