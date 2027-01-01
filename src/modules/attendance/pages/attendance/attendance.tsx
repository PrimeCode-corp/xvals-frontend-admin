import { CircleAlert, DoorOpen, Search, Users } from 'lucide-react'
import { useRef, useState } from 'react'
import { toast } from 'sonner'

import { useEventPermissions, useEventReference } from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { type ISegmentedOption, SegmentedControl } from '@/shared/components/segmented-control'
import { Button } from '@/shared/components/ui/button'
import { Card } from '@/shared/components/ui/card'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/components/ui/input-group'
import { Skeleton } from '@/shared/components/ui/skeleton'

import { useAttendance } from '../../hooks/useAttendance'
import { useSetEntry } from '../../hooks/useSetEntry'
import {
  selectFilter,
  selectSearch,
  selectSetFilter,
  selectSetSearch,
  useAttendanceFiltersStore,
} from '../../stores/attendance.store'
import type { AttendanceGuest } from '../../types/attendance.schemas'
import {
  attendanceCounts,
  type AttendanceFilter,
  companionsText,
  filterAttendance,
  tableText,
} from '../../utils/attendance-list'
import { attendanceStyles as styles } from './attendance.styles'
import { AttendanceRow } from './components/AttendanceRow'
import { AttendanceSummary } from './components/AttendanceSummary'
import { CheckInDialog } from './components/CheckInDialog'
import { UndoEntryDialog } from './components/UndoEntryDialog'

const NO_GUESTS: AttendanceGuest[] = []
/** Filas que se pintan de entrada; el resto, con "Mostrar más". */
const PAGE_SIZE = 60

const EMPTY_TEXT: Record<AttendanceFilter, string> = {
  todos: 'Aún no hay invitados registrados.',
  por_llegar: 'No queda ningún confirmado por llegar.',
  ingresaron: 'Aún no ingresa nadie.',
}

export function AttendancePage() {
  const attendance = useAttendance()
  const guests = attendance.data?.invitados ?? NO_GUESTS
  // Cliente: solo lectura
  const canWrite = useEventPermissions().can('attendance.write')
  const setEntry = useSetEntry()
  const eventReference = useEventReference()

  const search = useAttendanceFiltersStore(selectSearch)
  const filter = useAttendanceFiltersStore(selectFilter)
  const setSearch = useAttendanceFiltersStore(selectSetSearch)
  const setFilter = useAttendanceFiltersStore(selectSetFilter)
  const searchRef = useRef<HTMLInputElement>(null)

  const [visible, setVisible] = useState(PAGE_SIZE)
  // Se guarda el id: los diálogos siguen al invitado actualizado de la lista
  const [checkingInId, setCheckingInId] = useState<number | null>(null)
  const [undoingId, setUndoingId] = useState<number | null>(null)
  const checkingIn = guests.find((g) => g.id === checkingInId) ?? null
  const undoing = guests.find((g) => g.id === undoingId) ?? null

  const counts = attendanceCounts(guests)
  const filtered = filterAttendance(guests, filter, search, eventReference)
  const shown = filtered.slice(0, visible)
  const pendingId = setEntry.isPending ? setEntry.variables.id : null

  const filterOptions: ISegmentedOption<AttendanceFilter>[] = [
    { value: 'todos', label: 'Todos', count: counts.todos, title: 'Todos los invitados' },
    {
      value: 'por_llegar',
      label: 'Por llegar',
      count: counts.por_llegar,
      title: 'Confirmados que aún no ingresan',
    },
    {
      value: 'ingresaron',
      label: 'Ingresaron',
      count: counts.ingresaron,
      title: 'Invitados que ya ingresaron',
    },
  ]

  const changeSearch = (value: string) => {
    setSearch(value)
    setVisible(PAGE_SIZE)
  }

  const changeFilter = (value: AttendanceFilter) => {
    setFilter(value)
    setVisible(PAGE_SIZE)
  }

  const checkIn = (guest: AttendanceGuest, extras: number) =>
    setEntry.mutate(
      { id: guest.id, entered: true, extras },
      {
        onSuccess: () => {
          toast.success(`${guest.nombre_visible} ingresó ${companionsText(extras)}.`, {
            description: tableText(guest),
          })
          setCheckingInId(null)
          // Lista para buscar al siguiente
          changeSearch('')
          searchRef.current?.focus()
        },
      },
    )

  // Sin pases extra no hay nada que preguntar: se registra con un toque
  const startCheckIn = (guest: AttendanceGuest) =>
    guest.pases_extra > 0 ? setCheckingInId(guest.id) : checkIn(guest, 0)

  const changeExtras = (guest: AttendanceGuest, extras: number) =>
    setEntry.mutate({ id: guest.id, entered: true, extras })

  const undo = (guest: AttendanceGuest) =>
    setEntry.mutate(
      { id: guest.id, entered: false },
      {
        onSuccess: () => toast.info(`Se deshizo el ingreso de ${guest.nombre_visible}.`),
        onSettled: () => setUndoingId(null),
      },
    )

  return (
    <section className={styles.page}>
      <PageHeader
        icon={DoorOpen}
        title="Asistencia"
        description={
          canWrite
            ? 'Registra a los invitados conforme llegan y con cuántos de sus pases extra ingresan.'
            : 'Revisa quiénes ya ingresaron al evento y con cuántos acompañantes.'
        }
      />

      {attendance.isError ? (
        <Callout tone="danger" icon={CircleAlert} title="No pudimos cargar la asistencia.">
          {getErrorMessage(attendance.error)}
          <div className={styles.calloutAction}>
            <Button variant="outline" size="sm" onClick={() => void attendance.refetch()}>
              Reintentar
            </Button>
          </div>
        </Callout>
      ) : (
        <>
          {attendance.data && <AttendanceSummary summary={attendance.data.resumen} />}

          <div className={styles.toolbar}>
            <InputGroup className={styles.search}>
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                ref={searchRef}
                type="search"
                placeholder={
                  guests.some((g) => g.referencia)
                    ? 'Buscar por nombre, celular o referencia'
                    : 'Buscar por nombre o celular'
                }
                aria-label="Buscar invitado"
                autoComplete="off"
                value={search}
                onChange={(e) => changeSearch(e.target.value)}
              />
            </InputGroup>
            <SegmentedControl
              ariaLabel="Filtrar por ingreso"
              options={filterOptions}
              value={filter}
              onChange={changeFilter}
            />
          </div>

          <Card className={styles.listCard}>
            {attendance.isPending ? (
              <div className={styles.skeletonList} aria-busy="true" aria-label="Cargando invitados">
                {[0, 1, 2, 3, 4].map((n) => (
                  <Skeleton key={n} className={styles.skeletonRow} />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Users}
                title={search.trim() ? 'Ningún invitado coincide' : 'Sin invitados aquí'}
                description={
                  search.trim()
                    ? `No encontramos a nadie con "${search.trim()}"${filter === 'todos' ? '' : ' en este filtro'}. Revisa cómo está escrito o búscalo por su celular.`
                    : EMPTY_TEXT[filter]
                }
              />
            ) : (
              <>
                <ul className={styles.list} aria-label="Invitados">
                  {shown.map((guest) => (
                    <AttendanceRow
                      key={guest.id}
                      guest={guest}
                      canWrite={canWrite}
                      isPending={pendingId === guest.id}
                      onCheckIn={startCheckIn}
                      onChangeExtras={changeExtras}
                      onUndo={(g) => setUndoingId(g.id)}
                    />
                  ))}
                </ul>
                {filtered.length > shown.length && (
                  <div className={styles.more}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setVisible((n) => n + PAGE_SIZE)}
                    >
                      Mostrar más ({filtered.length - shown.length})
                    </Button>
                  </div>
                )}
              </>
            )}
          </Card>
        </>
      )}

      <CheckInDialog
        guest={checkingIn}
        isPending={setEntry.isPending}
        onConfirm={checkIn}
        onClose={() => setCheckingInId(null)}
      />
      <UndoEntryDialog
        guest={undoing}
        isPending={setEntry.isPending}
        onConfirm={undo}
        onClose={() => setUndoingId(null)}
      />
    </section>
  )
}
