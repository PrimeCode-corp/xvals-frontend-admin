import { Ellipsis, Pencil, Trash2, UserPlus, X } from 'lucide-react'

import { type Participant, ParticipantStatusBadge } from '@/modules/participants'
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
import { Progress } from '@/shared/components/ui/progress'
import { cn } from '@/shared/utils/cn'
import { countLabel } from '@/shared/utils/count-label'

import type { SeatingTable } from '../../../types/seating.schemas'
import { willNotAttend } from '../../../utils/seating-stats'
import { seatingStyles as styles } from '../seating.styles'

interface ITableCardProps {
  table: SeatingTable
  /** Invitados sentados en la mesa, por nombre. */
  guests: Participant[]
  /** Con `seating.write`: editar, eliminar, agregar y quitar invitados. */
  canWrite: boolean
  /** Invitado al que se le está quitando la mesa (su botón queda deshabilitado). */
  removingId: number | null
  onAddGuests: (table: SeatingTable) => void
  onRemoveGuest: (table: SeatingTable, guest: Participant) => void
  onEdit: (table: SeatingTable) => void
  onDelete: (table: SeatingTable) => void
}

/** Una mesa: ocupación (invitados, sin pases extra) y quiénes se sientan en ella. */
export function TableCard({
  table,
  guests,
  canWrite,
  removingId,
  onAddGuests,
  onRemoveGuest,
  onEdit,
  onDelete,
}: ITableCardProps) {
  const full = table.disponibles === 0
  const headingId = `mesa-${table.id}-titulo`

  return (
    <Card className={styles.card} role="region" aria-labelledby={headingId}>
      <div className={styles.head}>
        <div className={styles.headText}>
          <h2 id={headingId} className={styles.title}>
            Mesa {table.numero}
          </h2>
          {table.nombre && <p className={styles.name}>{table.nombre}</p>}
        </div>
        <div className={styles.headEnd}>
          {full && (
            <ToneBadge tone="success" size="sm">
              Completa
            </ToneBadge>
          )}
          {canWrite && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    title="Acciones"
                    aria-label={`Acciones de la mesa ${table.numero}`}
                  />
                }
              >
                <Ellipsis />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onEdit(table)}>
                  <Pencil /> Editar mesa
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={() => onDelete(table)}>
                  <Trash2 /> Eliminar mesa
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className={styles.occupancy}>
        <div className={styles.occupancyLine}>
          <span>
            <span className={styles.occupancyValue}>{table.ocupados}</span> de{' '}
            {countLabel(table.capacidad, 'asiento', 'asientos')}
          </span>
          <span>{countLabel(table.confirmados, 'confirmado', 'confirmados')}</span>
        </div>
        <Progress
          className={styles.meter}
          data-full={full}
          value={table.ocupados}
          max={table.capacidad}
          aria-label={`Ocupación de la mesa ${table.numero}`}
        />
      </div>

      {guests.length === 0 ? (
        <p className={styles.emptySeats}>Aún no hay invitados en esta mesa.</p>
      ) : (
        <ul className={styles.guests}>
          {guests.map((guest) => (
            <li key={guest.id} className={styles.guest}>
              <span className={cn(styles.guestName, willNotAttend(guest) && styles.guestNameOff)}>
                {guest.nombre_visible}
              </span>
              {/* Aquí no cabe para todos: solo donde el nombre no distingue a uno de otro */}
              {guest.anonimizado && <ReferenceTag reference={guest.referencia} />}
              {/* El estado solo se marca cuando no es el esperado en una mesa (confirmado) */}
              {guest.estado !== 'confirmado' && (
                <ParticipantStatusBadge status={guest.estado} size="sm" />
              )}
              {canWrite && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  className={styles.removeButton}
                  title="Quitar de la mesa"
                  aria-label={`Quitar a ${guest.nombre_visible} de la mesa ${table.numero}`}
                  disabled={removingId === guest.id}
                  onClick={() => onRemoveGuest(table, guest)}
                >
                  <X />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {canWrite && (
        <div className={styles.footer}>
          <Button
            variant="outline"
            size="sm"
            className={styles.footerButton}
            disabled={full}
            title={full ? 'La mesa no tiene asientos libres' : undefined}
            aria-label={`Agregar invitados a la mesa ${table.numero}`}
            onClick={() => onAddGuests(table)}
          >
            <UserPlus /> Agregar invitados
          </Button>
        </div>
      )}
    </Card>
  )
}
