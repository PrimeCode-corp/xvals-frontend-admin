import {
  Armchair,
  CircleAlert,
  LayoutGrid,
  Plus,
  TriangleAlert,
  UserCheck,
  UserRoundX,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { useEventPermissions } from '@/modules/events'
import { type Participant, ParticipantStatusBadge, useParticipants } from '@/modules/participants'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { ReferenceTag } from '@/shared/components/reference-tag'
import { StatCard } from '@/shared/components/stat-card'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'

import { useAssignTable } from '../../hooks/useTableMutations'
import { useTables } from '../../hooks/useTables'
import type { SeatingTable } from '../../types/seating.schemas'
import {
  groupByTable,
  nextTableNumber,
  summarizeSeating,
  unseatedParticipants,
} from '../../utils/seating-stats'
import { AssignGuestsDialog } from './components/AssignGuestsDialog'
import { DeleteTableDialog } from './components/DeleteTableDialog'
import { TableCard } from './components/TableCard'
import { type ITableFormTarget, TableFormDialog } from './components/TableFormDialog'
import { seatingStyles as styles } from './seating.styles'

const NO_GUESTS: Participant[] = []

export function SeatingPage() {
  const tablesQuery = useTables()
  const { data: tables = [] } = tablesQuery
  const { data: participants = [], isPending: participantsPending } = useParticipants()
  // Cliente: solo lectura
  const canWrite = useEventPermissions().can('seating.write')
  const assign = useAssignTable()

  const [formTarget, setFormTarget] = useState<ITableFormTarget | null>(null)
  // Se guarda el id: los diálogos siguen a la mesa actualizada de la lista
  const [assigningId, setAssigningId] = useState<number | null>(null)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const assigning = tables.find((t) => t.id === assigningId) ?? null
  const deleting = tables.find((t) => t.id === deletingId) ?? null

  const isPending = tablesQuery.isPending || participantsPending
  const guestsByTable = groupByTable(participants)
  const summary = summarizeSeating(tables, participants)
  const unseated = unseatedParticipants(participants)
  const value = (n: number) => (isPending ? '—' : n)

  const openCreate = () => setFormTarget({ table: null, suggestedNumber: nextTableNumber(tables) })

  const removeGuest = (table: SeatingTable, guest: Participant) =>
    assign.mutate(
      { tableId: null, participantIds: [guest.id] },
      {
        onSuccess: () =>
          toast.info(`${guest.nombre_visible} ya no está en la mesa ${table.numero}.`),
      },
    )

  const releaseNotAttending = () => {
    const ids = summary.notAttendingSeated.map((p) => p.id)
    assign.mutate(
      { tableId: null, participantIds: ids },
      {
        onSuccess: ({ asignados }) =>
          toast.info(`${countLabel(asignados, 'asiento liberado', 'asientos liberados')}.`),
      },
    )
  }

  // Quitar a uno solo: su botón se deshabilita mientras tanto
  const removingId =
    assign.isPending &&
    assign.variables.tableId === null &&
    assign.variables.participantIds.length === 1
      ? assign.variables.participantIds[0]
      : null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Armchair}
        title="Mesas"
        description={
          canWrite
            ? 'Crea las mesas del evento y sienta a cada invitado en una. Cada invitado ocupa un asiento; sus pases extra no cuentan.'
            : 'Revisa las mesas del evento y quién se sienta en cada una.'
        }
        actions={
          canWrite && (
            <Button onClick={openCreate} disabled={tablesQuery.isPending}>
              <Plus /> Nueva mesa
            </Button>
          )
        }
      />

      {tablesQuery.isError ? (
        <Callout tone="danger" icon={CircleAlert} title="No pudimos cargar las mesas.">
          {getErrorMessage(tablesQuery.error)}
          <div className={styles.calloutAction}>
            <Button variant="outline" size="sm" onClick={() => void tablesQuery.refetch()}>
              Reintentar
            </Button>
          </div>
        </Callout>
      ) : (
        <>
          <div className={styles.stats}>
            <StatCard
              icon={LayoutGrid}
              label="Mesas"
              value={value(summary.tables)}
              hint={`${countLabel(summary.seats, 'asiento', 'asientos')} en total`}
              tone="primary"
            />
            <StatCard
              icon={UserCheck}
              label="Invitados sentados"
              value={value(summary.seated)}
              hint={`${countLabel(summary.seatedConfirmed, 'confirmado', 'confirmados')} · sin contar pases extra`}
              tone="success"
            />
            <StatCard
              icon={Armchair}
              label="Asientos libres"
              value={value(summary.free)}
              hint={`de ${countLabel(summary.seats, 'asiento', 'asientos')}`}
              tone="accent"
            />
            <StatCard
              icon={UserRoundX}
              label="Sin mesa"
              value={value(summary.unseated)}
              hint={`${countLabel(summary.unseatedConfirmed, 'confirmado', 'confirmados')} por sentar`}
              tone="warning"
            />
          </div>

          {summary.notAttendingSeated.length > 0 && (
            <Callout
              tone="warning"
              icon={TriangleAlert}
              title={
                summary.notAttendingSeated.length === 1
                  ? '1 invitado sentado ya no asistirá.'
                  : `${summary.notAttendingSeated.length} invitados sentados ya no asistirán.`
              }
            >
              Respondieron que no o su invitación fue cancelada, pero siguen ocupando su asiento.
              {canWrite && (
                <div className={styles.calloutAction}>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={assign.isPending}
                    onClick={releaseNotAttending}
                  >
                    {assign.isPending && removingId === null && <Spinner aria-hidden />}
                    Liberar sus asientos
                  </Button>
                </div>
              )}
            </Callout>
          )}

          {isPending ? (
            <div className={styles.grid} aria-busy="true" aria-label="Cargando mesas">
              {[0, 1, 2].map((n) => (
                <Skeleton key={n} className={styles.skeletonCard} />
              ))}
            </div>
          ) : tables.length === 0 ? (
            <Card>
              <EmptyState
                icon={Armchair}
                title="Aún no hay mesas"
                description={
                  canWrite
                    ? 'Crea la primera mesa para empezar a sentar a los invitados.'
                    : 'Cuando se creen las mesas del evento, aparecerán aquí.'
                }
                action={
                  canWrite && (
                    <Button onClick={openCreate}>
                      <Plus /> Nueva mesa
                    </Button>
                  )
                }
              />
            </Card>
          ) : (
            <div className={styles.grid}>
              {tables.map((table) => (
                <TableCard
                  key={table.id}
                  table={table}
                  guests={guestsByTable.get(table.id) ?? NO_GUESTS}
                  canWrite={canWrite}
                  removingId={removingId}
                  onAddGuests={(t) => setAssigningId(t.id)}
                  onRemoveGuest={removeGuest}
                  onEdit={(t) => setFormTarget({ table: t, suggestedNumber: t.numero })}
                  onDelete={(t) => setDeletingId(t.id)}
                />
              ))}
            </div>
          )}

          {!isPending && tables.length > 0 && unseated.length > 0 && (
            <Card className={styles.unseatedCard} role="region" aria-labelledby="sin-mesa-titulo">
              <div className={styles.unseatedHead}>
                <h2 id="sin-mesa-titulo" className={styles.unseatedTitle}>
                  Invitados sin mesa
                </h2>
                <p className={styles.unseatedHint}>
                  {countLabel(unseated.length, 'invitado', 'invitados')} que pueden asistir
                  {canWrite && ' · usa "Agregar invitados" en una mesa para sentarlos'}
                </p>
              </div>
              <ul className={styles.unseatedList}>
                {unseated.map((p) => (
                  <li key={p.id} className={styles.unseatedItem}>
                    <span className={styles.guestName}>{p.nombre_visible}</span>
                    {p.anonimizado && <ReferenceTag reference={p.referencia} />}
                    {p.estado !== 'confirmado' && (
                      <ParticipantStatusBadge status={p.estado} size="sm" />
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}

      <TableFormDialog target={formTarget} onClose={() => setFormTarget(null)} />
      <AssignGuestsDialog
        table={assigning}
        participants={participants}
        onClose={() => setAssigningId(null)}
      />
      <DeleteTableDialog table={deleting} onClose={() => setDeletingId(null)} />
    </section>
  )
}
