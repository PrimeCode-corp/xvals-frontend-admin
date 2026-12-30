import { CalendarHeart, Check, ChevronsUpDown, List } from 'lucide-react'
import { Link, useLocation } from 'react-router'

import { EVENTS_ROUTES, eventPath, eventSection, useActiveEvent, useEvents } from '@/modules/events'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  eventTitle,
  formatEventDate,
  quinceaneraFirstName,
  quinceaneraFullName,
} from '@/shared/utils/event-info'

import { appSidebarStyles as styles } from '../MainLayout.styles'

interface IEventSwitcherProps {
  /** Al elegir una opción (cierra el menú en móvil). */
  onNavigate: () => void
}

/** Evento activo del menú lateral y, al pulsarlo, los demás. Conserva la sección abierta. */
export function EventSwitcher({ onNavigate }: IEventSwitcherProps) {
  const { pathname } = useLocation()
  const { eventId, event, isResolving } = useActiveEvent()
  // La carga la dispara `useActiveEvent`, según los permisos
  const { data: events = [] } = useEvents({ enabled: false })
  const section = eventSection(pathname) ?? '/'
  const date = formatEventDate(event?.fecha)
  const title =
    eventId === null && !isResolving
      ? events.length > 0
        ? 'Elige un quinceaños'
        : 'Sin quinceaños'
      : eventTitle(quinceaneraFirstName(event?.nombre_quinceanera))

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={styles.event} title="Cambiar de quinceaños">
        <span className={styles.eventIcon}>
          <CalendarHeart />
        </span>
        <span className={styles.eventText}>
          <span className={styles.eventName}>{title}</span>
          {/* Sin fecha (evento sin fecha o cargando): la línea no se muestra */}
          {date && <span className={styles.eventDate}>{date}</span>}
        </span>
        <ChevronsUpDown className={styles.eventChevron} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {events.map(({ id, nombre_quinceanera: name, estado }) => (
          <DropdownMenuItem
            key={id}
            render={
              <Link
                to={eventPath(id, section)}
                aria-current={id === eventId ? 'true' : undefined}
                onClick={onNavigate}
              />
            }
          >
            <span className={styles.eventOption}>
              {quinceaneraFullName(name)}
              {estado === 'finalizado' && ' (archivado)'}
            </span>
            {id === eventId && <Check aria-hidden />}
          </DropdownMenuItem>
        ))}
        {events.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem render={<Link to={EVENTS_ROUTES.LIST} onClick={onNavigate} />}>
          <List /> Ver todos los quinceaños
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
