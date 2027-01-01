import { CalendarDays, CircleAlert, Hash, RotateCcw, Trash2, UserRound, Users } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { ReferenceTag } from '@/shared/components/reference-tag'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'
import {
  eventTitle,
  formatEventDate,
  quinceaneraFirstName,
  quinceaneraFullName,
} from '@/shared/utils/event-info'
import { formatDateTime } from '@/shared/utils/format-date'

import { useDeletedEvents } from '../../../hooks/useEvents'
import type { DeletedEvent } from '../../../types/events.schemas'
import { eventsStyles as styles } from '../events.styles'
import { RestoreEventDialog } from './RestoreEventDialog'

/** Quinceaños eliminados: quién y cuándo, y restaurarlos. */
export function DeletedEvents() {
  const { data: events, isPending, isError, error, refetch } = useDeletedEvents()
  const [restoring, setRestoring] = useState<DeletedEvent | null>(null)

  if (isPending) {
    return (
      <p className={styles.loading}>
        <Spinner aria-hidden /> Cargando eliminados…
      </p>
    )
  }

  if (isError) {
    return (
      <Callout tone="danger" icon={CircleAlert} title="No pudimos cargar los eliminados.">
        {getErrorMessage(error)}
        <div className={styles.calloutAction}>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </div>
      </Callout>
    )
  }

  return (
    <>
      {events.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title="No hay quinceaños eliminados"
          description="Cuando alguien elimine uno, podrás restaurarlo desde aquí."
        />
      ) : (
        <div className={styles.grid}>
          {events.map((event) => (
            <DeletedEventCard key={event.id} event={event} onRestore={() => setRestoring(event)} />
          ))}
        </div>
      )}
      {restoring && <RestoreEventDialog event={restoring} onClose={() => setRestoring(null)} />}
    </>
  )
}

interface IDeletedEventCardProps {
  event: DeletedEvent
  onRestore: () => void
}

function DeletedEventCard({ event, onRestore }: IDeletedEventCardProps) {
  const name = quinceaneraFullName(event.nombre_quinceanera)

  return (
    <Card className={styles.card} role="article" aria-label={name}>
      <div className={styles.head}>
        <div className={styles.headText}>
          <h2 className={styles.title}>
            {eventTitle(quinceaneraFirstName(event.nombre_quinceanera))}
          </h2>
          <p className={styles.name}>{name}</p>
        </div>
      </div>

      <div className={styles.facts}>
        <span className={styles.fact}>
          <Trash2 aria-hidden />
          <span>
            Eliminado el {formatDateTime(event.eliminado_en)}
            {event.eliminado_por && ` por ${event.eliminado_por.name}`}
          </span>
        </span>
        <span className={styles.fact}>
          <CalendarDays aria-hidden />
          <span className={styles.factText}>{formatEventDate(event.fecha) ?? 'Sin fecha'}</span>
        </span>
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

      <div className={styles.footer}>
        <Button
          variant="secondary"
          className={styles.footerButton}
          aria-label={`Restaurar ${name}`}
          onClick={onRestore}
        >
          <RotateCcw /> Restaurar
        </Button>
      </div>
    </Card>
  )
}
