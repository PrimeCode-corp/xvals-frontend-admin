import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  Ellipsis,
  Hash,
  MapPin,
  Pencil,
  Trash2,
  UserCog,
  UserMinus,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react'
import { Link } from 'react-router'

import { ReferenceTag } from '@/shared/components/reference-tag'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { countLabel } from '@/shared/utils/count-label'
import {
  eventTitle,
  formatEventDate,
  quinceaneraFirstName,
  quinceaneraFullName,
} from '@/shared/utils/event-info'

import { UnlinkRequestNotice } from '../../../components/unlink-request'
import type { QuinceEvent } from '../../../types/events.schemas'
import { formatEventTime } from '../../../utils/event-form'
import { eventPath } from '../../../utils/event-path'
import { eventsStyles as styles } from '../events.styles'

/** Acciones del menú que abren un diálogo. */
export type EventAction =
  | 'delete'
  | 'assign'
  | 'create-host'
  | 'unlink-host'
  | 'unlink'
  | 'request-unlink'

interface IEventCardProps {
  event: QuinceEvent
  /** Se está archivando o reabriendo. */
  isChangingStatus: boolean
  onEdit: () => void
  onToggleStatus: () => void
  onAction: (action: EventAction) => void
}

/** Un evento: cuándo, dónde, cuántos invitados y sus acciones. */
export function EventCard({
  event,
  isChangingStatus,
  onEdit,
  onToggleStatus,
  onAction,
}: IEventCardProps) {
  const name = quinceaneraFullName(event.nombre_quinceanera)
  const { permisos } = event
  const canAssign = permisos.asignar_planner || permisos.asignar_anfitrion
  // Con planner y anfitrión se elige quién lo conserva; con solo anfitrión, se le quita
  const canUnlink = permisos.desvincular && event.planner !== null && event.anfitrion !== null
  const canUnlinkHost = !canUnlink && permisos.desvincular_anfitrion && event.anfitrion !== null
  const canRequestUnlink = permisos.solicitar_desvinculacion
  const hasPeopleActions =
    permisos.crear_anfitrion || canAssign || canUnlink || canUnlinkHost || canRequestUnlink
  const active = event.estado === 'activo'
  const date = formatEventDate(event.fecha)
  const time = formatEventTime(event.hora)

  return (
    <Card className={styles.card} role="article" aria-label={name}>
      <div className={styles.head}>
        <div className={styles.headText}>
          <h2 className={styles.title}>
            {eventTitle(quinceaneraFirstName(event.nombre_quinceanera))}
          </h2>
          <p className={styles.name}>{name}</p>
        </div>
        <div className={styles.headEnd}>
          {event.invitacion_expirada && (
            <ToneBadge
              tone="warning"
              size="sm"
              title="Pasó la fecha del evento: los enlaces de los invitados ya no abren"
            >
              Invitación expirada
            </ToneBadge>
          )}
          {!event.enlace_disponible && (
            <ToneBadge
              tone="warning"
              size="sm"
              title="Los enlaces de sus invitados no abren: no se puede invitar"
            >
              {event.invitacion_web === 'retirada'
                ? 'Invitación web retirada'
                : 'Invitación web sin publicar'}
            </ToneBadge>
          )}
          <ToneBadge tone={active ? 'success' : 'neutral'} size="sm">
            {active ? 'Activo' : 'Archivado'}
          </ToneBadge>
          {(permisos.editar || permisos.eliminar || hasPeopleActions) && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Acciones"
                    aria-label={`Acciones para ${name}`}
                  />
                }
              >
                <Ellipsis />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {permisos.editar && (
                  <>
                    <DropdownMenuItem onClick={onEdit}>
                      <Pencil /> Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onToggleStatus} disabled={isChangingStatus}>
                      {active ? <Archive /> : <ArchiveRestore />}
                      {active ? 'Archivar' : 'Reabrir'}
                    </DropdownMenuItem>
                  </>
                )}
                {permisos.crear_anfitrion && (
                  <DropdownMenuItem onClick={() => onAction('create-host')}>
                    <UserPlus /> Crear anfitrión
                  </DropdownMenuItem>
                )}
                {canAssign && (
                  <DropdownMenuItem onClick={() => onAction('assign')}>
                    <UserCog /> Asignar responsables
                  </DropdownMenuItem>
                )}
                {canUnlink && (
                  <DropdownMenuItem onClick={() => onAction('unlink')}>
                    <UserMinus /> Desvincular
                  </DropdownMenuItem>
                )}
                {canUnlinkHost && (
                  <DropdownMenuItem onClick={() => onAction('unlink-host')}>
                    <UserMinus /> Desvincular anfitrión
                  </DropdownMenuItem>
                )}
                {canRequestUnlink && (
                  <DropdownMenuItem onClick={() => onAction('request-unlink')}>
                    <UserMinus /> Solicitar desvinculación
                  </DropdownMenuItem>
                )}
                {permisos.eliminar && (permisos.editar || hasPeopleActions) && (
                  <DropdownMenuSeparator />
                )}
                {permisos.eliminar && (
                  <DropdownMenuItem variant="destructive" onClick={() => onAction('delete')}>
                    <Trash2 /> Eliminar
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className={styles.facts}>
        <span className={styles.fact}>
          <CalendarDays aria-hidden />
          <span className={styles.factText}>
            {date ? [date, time].filter(Boolean).join(' · ') : 'Sin fecha'}
          </span>
        </span>
        {event.lugar_nombre && (
          <span className={styles.fact}>
            <MapPin aria-hidden />
            <span className={styles.factText}>{event.lugar_nombre}</span>
          </span>
        )}
        <span className={styles.fact}>
          <Users aria-hidden />
          <span className={styles.factText}>
            {countLabel(event.total_invitados, 'invitado', 'invitados')}
          </span>
        </span>
        {event.planner && (
          <span className={styles.fact}>
            <UserRound aria-hidden />
            <span className={styles.factText}>Planner: {event.planner.name}</span>
          </span>
        )}
        {event.anfitrion && (
          <span className={styles.fact}>
            <UserRound aria-hidden />
            <span className={styles.factText}>Anfitrión: {event.anfitrion.name}</span>
          </span>
        )}
        {event.referencia && (
          <span className={styles.fact}>
            <Hash aria-hidden />
            <ReferenceTag
              reference={event.referencia}
              title="Referencia del quinceaños, para soporte"
            />
          </span>
        )}
      </div>

      {event.solicitud_desvinculacion && (
        <div className={styles.request}>
          <UnlinkRequestNotice event={event} />
        </div>
      )}

      <div className={styles.footer}>
        <Button
          variant="secondary"
          className={styles.footerButton}
          nativeButton={false}
          render={<Link to={eventPath(event.id)} aria-label={`Abrir ${name}`} />}
        >
          Abrir
        </Button>
      </div>
    </Card>
  )
}
