import { Search, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { useEventReference } from '@/modules/events'
import { type Participant, ParticipantStatusBadge } from '@/modules/participants'
import { ReferenceTag } from '@/shared/components/reference-tag'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/components/ui/input-group'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'

import { useAssignTable } from '../../../hooks/useTableMutations'
import type { SeatingTable } from '../../../types/seating.schemas'
import { assignCandidates } from '../../../utils/seating-stats'
import { seatingStyles as styles } from '../seating.styles'

interface IAssignGuestsDialogProps {
  /** Mesa a la que se agregan invitados; `null` cierra el diálogo. */
  table: SeatingTable | null
  participants: Participant[]
  onClose: () => void
}

/**
 * Elegir a quién sentar en una mesa. Lista a quienes aún no tienen mesa (opcionalmente también a
 * los de otras mesas, que se mueven) y no deja elegir más invitados que asientos libres.
 */
export function AssignGuestsDialog({ table, participants, onClose }: IAssignGuestsDialogProps) {
  return (
    <Dialog open={table !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialogWide}>
        {table && (
          <AssignGuests key={table.id} table={table} participants={participants} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IAssignGuestsProps {
  table: SeatingTable
  participants: Participant[]
  onDone: () => void
}

/** Se monta uno por apertura: cada mesa empieza con la búsqueda y las casillas limpias. */
function AssignGuests({ table, participants, onDone }: IAssignGuestsProps) {
  const assign = useAssignTable()
  const eventReference = useEventReference()
  // Estado de UI del diálogo: búsqueda, filtro y casillas (no es un formulario con campos)
  const [search, setSearch] = useState('')
  const [includeSeated, setIncludeSeated] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())

  const candidates = assignCandidates(participants, table.id, {
    search,
    includeSeated,
    eventReference,
  })
  // Solo cuenta lo que sigue siendo elegible (la lista se refresca por detrás)
  const eligibleIds = new Set(
    assignCandidates(participants, table.id, { search: '', includeSeated: true }).map((p) => p.id),
  )
  const selectedIds = [...selected].filter((id) => eligibleIds.has(id))
  const free = table.disponibles
  const remaining = free - selectedIds.length

  /** Al ocultar a los de otras mesas se desmarcan: nada queda elegido sin verse. */
  const changeIncludeSeated = (include: boolean) => {
    setIncludeSeated(include)
    if (include) return
    const seated = new Set(participants.filter((p) => p.mesa).map((p) => p.id))
    setSelected((prev) => new Set([...prev].filter((id) => !seated.has(id))))
  }

  const toggle = (id: number, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  const onSubmit = () => {
    assign.mutate(
      { tableId: table.id, participantIds: selectedIds },
      {
        onSuccess: ({ asignados, movidos }) => {
          const seated = countLabel(asignados, 'invitado sentado', 'invitados sentados')
          toast.success(`${seated} en la mesa ${table.numero}.`, {
            description:
              movidos > 0 ? `${countLabel(movidos, 'venía', 'venían')} de otra mesa.` : undefined,
          })
          onDone()
        },
      },
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Agregar invitados a la mesa {table.numero}</DialogTitle>
        <DialogDescription>
          {table.nombre ? `${table.nombre} · ` : ''}
          {countLabel(free, 'asiento libre', 'asientos libres')} de {table.capacidad}. Cada invitado
          ocupa un asiento; sus pases extra no cuentan.
        </DialogDescription>
      </DialogHeader>

      <div className={styles.assignToolbar}>
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder={
              participants.some((p) => p.referencia)
                ? 'Buscar por nombre o referencia'
                : 'Buscar por nombre'
            }
            aria-label="Buscar invitados"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>
        <label className={styles.assignToggle}>
          <Checkbox checked={includeSeated} onCheckedChange={changeIncludeSeated} />
          Mostrar también a quienes ya tienen mesa (se moverán a esta)
        </label>
      </div>

      <div className={styles.candidates} role="group" aria-label="Invitados para sentar">
        {candidates.length === 0 ? (
          <p className={styles.candidatesEmpty}>
            {search.trim()
              ? 'Ningún invitado coincide con la búsqueda.'
              : includeSeated
                ? 'No hay más invitados para sentar en esta mesa.'
                : 'Todos los invitados que pueden asistir ya tienen mesa.'}
          </p>
        ) : (
          candidates.map((p) => {
            const checked = selected.has(p.id)
            return (
              <label key={p.id} className={styles.candidate}>
                <Checkbox
                  checked={checked}
                  // Sin asientos libres no se marcan más (sí se pueden desmarcar)
                  disabled={!checked && remaining <= 0}
                  onCheckedChange={(next) => toggle(p.id, next)}
                />
                {/* Debajo: al lado, el nombre se cortaría en un teléfono */}
                <span className={styles.candidateText}>
                  <span className={styles.candidateName}>{p.nombre_visible}</span>
                  <ReferenceTag reference={p.referencia} />
                </span>
                {p.mesa && <span className={styles.candidateFrom}>Mesa {p.mesa.numero}</span>}
                {p.estado !== 'confirmado' && (
                  <ParticipantStatusBadge status={p.estado} size="sm" />
                )}
              </label>
            )
          })
        )}
      </div>

      <p className={styles.assignSummary} aria-live="polite">
        <span>
          <span className={styles.assignSummaryStrong}>
            {countLabel(selectedIds.length, 'seleccionado', 'seleccionados')}
          </span>
        </span>
        <span>
          {remaining > 0
            ? `${countLabel(remaining, 'asiento', 'asientos')} por ocupar`
            : 'La mesa quedará completa'}
        </span>
      </p>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" disabled={assign.isPending} />}>
          Cancelar
        </DialogClose>
        <Button onClick={onSubmit} disabled={assign.isPending || selectedIds.length === 0}>
          {assign.isPending ? <Spinner aria-hidden /> : <UserPlus />}
          Sentar en la mesa
        </Button>
      </DialogFooter>
    </>
  )
}
