import { CalendarHeart, CircleAlert, Plus, UserMinus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'

import { type Account, CreateUserDialog, useAccount } from '@/modules/security'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { SegmentedControl } from '@/shared/components/segmented-control'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { UnlinkPeopleDialog } from '../../components/unlink-people-dialog'
import { UnlinkTextDialog } from '../../components/unlink-request'
import { EVENT_ERROR_REASONS } from '../../constants/events.constants'
import { useUpdateEvent } from '../../hooks/useEventMutations'
import { useEvents } from '../../hooks/useEvents'
import type { QuinceEvent } from '../../types/events.schemas'
import { isEventNotFound } from '../../utils/event-errors'
import { eventPath } from '../../utils/event-path'
import { toastOutdatedEvent } from '../../utils/event-toasts'
import { isUnlinkReported } from '../../utils/unlink-request'
import { AssignPeopleDialog } from './components/AssignPeopleDialog'
import { DeletedEvents } from './components/DeletedEvents'
import { DeleteEventDialog } from './components/DeleteEventDialog'
import { type EventAction, EventCard } from './components/EventCard'
import { EventFormDialog } from './components/EventFormDialog'
import { UnlinkHostDialog } from './components/UnlinkHostDialog'
import { eventsStyles as styles } from './events.styles'

type EventsView = 'actuales' | 'reportadas' | 'eliminados'

/** Cupo de eventos, activos y archivados (solo lo tiene el planner). */
function quotaText(quota: Account['eventos'] | undefined): string {
  if (quota?.total == null || quota.limite == null) return ''
  const used = `Tienes ${quota.total} de ${quota.limite} quinceaños.`
  return quota.motivo === EVENT_ERROR_REASONS.LIMIT ? `${used} Elimina uno para crear otro.` : used
}

/** Lista de quinceaños: abrir uno, crear, editar, archivar o reabrir, eliminar y restaurar. */
export function EventsPage() {
  const navigate = useNavigate()
  const { data: events, isPending, isError, error, refetch } = useEvents()
  const { data: account } = useAccount()
  const quota = account?.eventos
  const canRestore = account?.puede_restaurar_eventos ?? false
  const [selectedView, setView] = useState<EventsView>('actuales')
  const view = canRestore ? selectedView : 'actuales'
  const canCreate = quota?.puede_crear ?? false
  const update = useUpdateEvent()
  // `null` en `event`: uno nuevo
  const [form, setForm] = useState<{ event: QuinceEvent | null } | null>(null)
  const [action, setAction] = useState<{ kind: EventAction; event: QuinceEvent } | null>(null)
  const closeAction = () => setAction(null)
  const reported = events?.filter(isUnlinkReported)
  const shown = (view === 'reportadas' ? reported : events) ?? []

  const toggleStatus = (event: QuinceEvent) => {
    const estado = event.estado === 'activo' ? 'finalizado' : 'activo'
    update.mutate(
      { id: event.id, changes: { estado } },
      {
        onSuccess: () =>
          toast.success(
            `El quinceaños de ${quinceaneraFullName(event.nombre_quinceanera)} ${
              estado === 'activo' ? 'está activo otra vez' : 'quedó archivado'
            }.`,
          ),
        onError: (failure) =>
          isEventNotFound(failure)
            ? toastOutdatedEvent(failure)
            : toast.error(getErrorMessage(failure)),
      },
    )
  }

  const createButton = (
    <Button onClick={() => setForm({ event: null })}>
      <Plus /> Nuevo quinceaños
    </Button>
  )

  return (
    <section className={styles.page}>
      <PageHeader
        icon={CalendarHeart}
        title="Quinceaños"
        description={['Elige el quinceaños con el que quieres trabajar.', quotaText(quota)]
          .filter(Boolean)
          .join(' ')}
        actions={canCreate && events && events.length > 0 && createButton}
      />

      {canRestore && (
        <SegmentedControl
          ariaLabel="Qué quinceaños ver"
          options={[
            { value: 'actuales', label: 'Quinceaños' },
            {
              value: 'reportadas',
              label: 'Reportados',
              count: reported?.length,
              title: 'Con una solicitud de desvinculación reportada por el anfitrión',
            },
            { value: 'eliminados', label: 'Eliminados' },
          ]}
          value={view}
          onChange={setView}
        />
      )}

      {view === 'eliminados' ? (
        <DeletedEvents />
      ) : isPending ? (
        <p className={styles.loading}>
          <Spinner aria-hidden /> Cargando quinceaños…
        </p>
      ) : isError ? (
        <Callout tone="danger" icon={CircleAlert} title="No pudimos cargar los quinceaños.">
          {getErrorMessage(error)}
          <div className={styles.calloutAction}>
            <Button variant="outline" size="sm" onClick={() => void refetch()}>
              Reintentar
            </Button>
          </div>
        </Callout>
      ) : events.length === 0 ? (
        <EmptyState
          icon={CalendarHeart}
          title="Aún no tienes un quinceaños"
          description={
            canCreate
              ? 'Crea el primero para registrar a sus invitados.'
              : 'Cuando te den acceso a uno, aparecerá aquí.'
          }
          action={canCreate && createButton}
        />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={UserMinus}
          title="No hay solicitudes reportadas"
          description="Aquí verás los quinceaños cuyo anfitrión pidió desvincularse y reportó a su planner."
        />
      ) : (
        <div className={styles.grid}>
          {shown.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              isChangingStatus={update.isPending && update.variables.id === event.id}
              onEdit={() => setForm({ event })}
              onToggleStatus={() => toggleStatus(event)}
              onAction={(kind) => setAction({ kind, event })}
            />
          ))}
        </div>
      )}

      {form && (
        <EventFormDialog
          event={form.event}
          onClose={() => setForm(null)}
          onCreated={(created) => {
            setForm(null)
            void navigate(eventPath(created.id))
          }}
        />
      )}
      {action?.kind === 'delete' && (
        <DeleteEventDialog event={action.event} onClose={closeAction} />
      )}
      {action?.kind === 'assign' && (
        <AssignPeopleDialog event={action.event} onClose={closeAction} />
      )}
      {action?.kind === 'unlink-host' && (
        <UnlinkHostDialog event={action.event} onClose={closeAction} />
      )}
      {action?.kind === 'unlink' && (
        <UnlinkPeopleDialog event={action.event} onClose={closeAction} />
      )}
      {action?.kind === 'request-unlink' && (
        <UnlinkTextDialog step="request" event={action.event} onClose={closeAction} />
      )}
      {action?.kind === 'create-host' && (
        <CreateUserDialog
          open
          onOpenChange={(open) => !open && closeAction()}
          hostOf={{
            id: action.event.id,
            name: quinceaneraFullName(action.event.nombre_quinceanera),
          }}
        />
      )}
    </section>
  )
}
