import { CircleCheck, LogIn, Minus, Plus, Undo2 } from 'lucide-react'

import { ParticipantStatusBadge } from '@/modules/participants'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'
import { cn } from '@/shared/utils/cn'
import { countLabel } from '@/shared/utils/count-label'
import { formatTime } from '@/shared/utils/format-date'

import type { AttendanceGuest } from '../../../types/attendance.schemas'
import { hasEntered, tableText } from '../../../utils/attendance-list'
import { attendanceStyles as styles } from '../attendance.styles'

/** Por qué no puede ingresar y qué hacer. */
const BLOCKED_HINT: Record<AttendanceGuest['estado'], string> = {
  pendiente: 'No confirmó. Inscríbelo en Participantes para registrar su ingreso.',
  rechazado: 'Respondió que no asistirá. Inscríbelo en Participantes para registrar su ingreso.',
  cancelado: 'Invitación cancelada. Reactívala en Participantes para registrar su ingreso.',
  confirmado: '',
}

interface IAttendanceRowProps {
  guest: AttendanceGuest
  /** Con `attendance.write`: registrar, corregir y deshacer. */
  canWrite: boolean
  /** Hay un cambio de este invitado en curso: sus botones quedan deshabilitados. */
  isPending: boolean
  onCheckIn: (guest: AttendanceGuest) => void
  onChangeExtras: (guest: AttendanceGuest, extras: number) => void
  onUndo: (guest: AttendanceGuest) => void
}

/** Un invitado en la puerta: su mesa, sus pases extra y si ya ingresó. */
export function AttendanceRow({
  guest,
  canWrite,
  isPending,
  onCheckIn,
  onChangeExtras,
  onUndo,
}: IAttendanceRowProps) {
  const entered = hasEntered(guest)
  const extras = guest.extras_ingresados
  // Lo que se puede sumar: nunca más de sus pases extra
  const maxExtras = Math.max(guest.pases_extra, extras)

  return (
    <li className={cn(styles.row, entered && styles.rowEntered)} aria-label={guest.nombre_visible}>
      <div className={styles.rowMain}>
        <p className={cn(styles.rowName, !guest.puede_ingresar && !entered && styles.rowNameOff)}>
          {guest.nombre_visible}
        </p>
        <div className={styles.rowMeta}>
          <span className={guest.mesa ? styles.rowTable : undefined}>{tableText(guest)}</span>
          <span>
            {guest.pases_extra > 0
              ? countLabel(guest.pases_extra, 'pase extra', 'pases extra')
              : 'Sin pases extra'}
          </span>
          {!guest.puede_ingresar && <ParticipantStatusBadge status={guest.estado} size="sm" />}
        </div>
      </div>

      <div className={styles.rowActions}>
        {entered && guest.ingreso_en ? (
          <>
            <ToneBadge tone="success" icon={CircleCheck}>
              Ingresó {formatTime(guest.ingreso_en)}
            </ToneBadge>
            {maxExtras > 0 && (
              <div className={styles.stepper}>
                {canWrite && (
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={`Un acompañante menos de ${guest.nombre_visible}`}
                    disabled={isPending || extras === 0}
                    onClick={() => onChangeExtras(guest, extras - 1)}
                  >
                    <Minus />
                  </Button>
                )}
                <span className={styles.stepperValue}>
                  <span className={styles.stepperStrong}>{extras}</span> de{' '}
                  {countLabel(maxExtras, 'extra', 'extras')}
                </span>
                {canWrite && (
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={`Un acompañante más de ${guest.nombre_visible}`}
                    disabled={isPending || extras >= guest.pases_extra}
                    onClick={() => onChangeExtras(guest, extras + 1)}
                  >
                    <Plus />
                  </Button>
                )}
              </div>
            )}
            {canWrite && (
              <Button
                variant="ghost"
                size="icon-sm"
                className={styles.undoButton}
                title="Deshacer ingreso"
                aria-label={`Deshacer el ingreso de ${guest.nombre_visible}`}
                disabled={isPending}
                onClick={() => onUndo(guest)}
              >
                <Undo2 />
              </Button>
            )}
          </>
        ) : !guest.puede_ingresar ? (
          <p className={styles.rowHint}>{BLOCKED_HINT[guest.estado]}</p>
        ) : canWrite ? (
          <Button
            className={styles.checkInButton}
            aria-label={`Registrar ingreso de ${guest.nombre_visible}`}
            disabled={isPending}
            onClick={() => onCheckIn(guest)}
          >
            {isPending ? <Spinner aria-hidden /> : <LogIn />} Registrar ingreso
          </Button>
        ) : (
          <p className={styles.rowHint}>Aún no llega</p>
        )}
      </div>
    </li>
  )
}
