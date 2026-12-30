import { Menu, RefreshCw } from 'lucide-react'
import { useLocation } from 'react-router'

import { AssistantLauncher } from '@/modules/assistant'
import { useActiveEvent, useEventPermissions } from '@/modules/events'
import { useSystemStatus } from '@/modules/system'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/components/ui/breadcrumb'
import { Button } from '@/shared/components/ui/button'
import { useSidebar } from '@/shared/components/ui/sidebar'

import { appTopbarStyles as styles } from '../MainLayout.styles'
import { findCurrentNav } from '../navigation'
import { StatusDot } from './StatusDot'

/** Barra superior: menú (móvil), miga de pan, asistente (pestaña central) y estado de la API. */
export function AppTopbar() {
  const { pathname } = useLocation()
  const { toggleSidebar } = useSidebar()
  const { apiOnline, isFetching, refetch } = useSystemStatus()
  const current = findCurrentNav(pathname)
  const { can } = useEventPermissions()
  const { eventId } = useActiveEvent()

  return (
    <header className={styles.root}>
      <Button
        variant="ghost"
        size="icon"
        className={styles.menuButton}
        onClick={toggleSidebar}
        aria-label="Abrir menú"
      >
        <Menu />
      </Button>

      {current && (
        <Breadcrumb className={styles.breadcrumb}>
          <BreadcrumbList className={styles.breadcrumbList}>
            <BreadcrumbItem>{current.group}</BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className={styles.current}>{current.item.label}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      )}

      {/* key: la conversación es sobre un evento; al cambiarlo empieza otra */}
      {can('assistant.use') && eventId !== null && (
        <AssistantLauncher key={eventId} chatEnabled={can('chat.use')} />
      )}

      <div className={styles.right}>
        <span
          className={styles.chip}
          title={apiOnline ? 'Backend Django disponible' : 'No se puede contactar al backend'}
        >
          <StatusDot level={apiOnline ? 'ok' : 'off'} />
          <span className={styles.chipLabel}>
            {apiOnline ? 'API conectada' : 'API desconectada'}
          </span>
        </span>
        <Button
          variant="secondary"
          size="icon"
          className={styles.refresh}
          onClick={() => void refetch()}
          disabled={isFetching}
          title="Actualizar estado del sistema"
          aria-label="Actualizar estado del sistema"
        >
          <RefreshCw className={isFetching ? styles.spin : undefined} />
        </Button>
      </div>
    </header>
  )
}
