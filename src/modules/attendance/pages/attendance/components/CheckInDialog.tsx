import { LogIn, Minus, Plus } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'

import type { AttendanceGuest } from '../../../types/attendance.schemas'
import { tableText } from '../../../utils/attendance-list'
import { attendanceStyles as styles } from '../attendance.styles'

interface ICheckInDialogProps {
  /** Invitado con pases extra que está ingresando; `null` cierra el diálogo. */
  guest: AttendanceGuest | null
  isPending: boolean
  onConfirm: (guest: AttendanceGuest, extras: number) => void
  onClose: () => void
}

/** Ingreso de un invitado con pases extra: se indica con cuántos acompañantes entra ahora. */
export function CheckInDialog({ guest, isPending, onConfirm, onClose }: ICheckInDialogProps) {
  return (
    <Dialog open={guest !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {guest && (
          <CheckInForm key={guest.id} guest={guest} isPending={isPending} onConfirm={onConfirm} />
        )}
      </DialogContent>
    </Dialog>
  )
}

type ICheckInFormProps = Omit<ICheckInDialogProps, 'guest' | 'onClose'> & { guest: AttendanceGuest }

/** Se monta uno por apertura: el contador empieza en 0 (los demás pueden llegar después). */
function CheckInForm({ guest, isPending, onConfirm }: ICheckInFormProps) {
  // Estado de UI del diálogo: un contador con − y + (no es un formulario con campos)
  const [extras, setExtras] = useState(0)
  const max = guest.pases_extra

  return (
    <>
      <DialogHeader>
        <DialogTitle>Registrar ingreso</DialogTitle>
        <DialogDescription>
          {guest.nombre_visible} · {tableText(guest)}
        </DialogDescription>
      </DialogHeader>

      <div className={styles.dialogBody}>
        <p className={styles.dialogQuestion} id="check-in-question">
          ¿Con cuántos acompañantes ingresa? Tiene {countLabel(max, 'pase extra', 'pases extra')}.
        </p>
        <div className={styles.counter} role="group" aria-labelledby="check-in-question">
          <Button
            variant="outline"
            size="icon-lg"
            className={styles.counterButton}
            aria-label="Un acompañante menos"
            disabled={isPending || extras === 0}
            onClick={() => setExtras((n) => Math.max(n - 1, 0))}
          >
            <Minus />
          </Button>
          <output className={styles.counterValue} aria-live="polite" aria-label="Acompañantes">
            {extras}
          </output>
          <Button
            variant="outline"
            size="icon-lg"
            className={styles.counterButton}
            aria-label="Un acompañante más"
            disabled={isPending || extras >= max}
            onClick={() => setExtras((n) => Math.min(n + 1, max))}
          >
            <Plus />
          </Button>
        </div>
        {max > 1 && (
          <div className={styles.counterQuick}>
            <Button
              variant="secondary"
              size="sm"
              disabled={isPending || extras === 0}
              onClick={() => setExtras(0)}
            >
              Ninguno
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={isPending || extras === max}
              onClick={() => setExtras(max)}
            >
              Todos ({max})
            </Button>
          </div>
        )}
        <p className={styles.dialogSummary}>
          {extras === 0
            ? 'Ingresa 1 persona: solo el invitado. Los demás se pueden sumar después.'
            : `Ingresan ${extras + 1} personas: el invitado y ${countLabel(extras, 'acompañante', 'acompañantes')}.`}
        </p>
      </div>

      <DialogFooter>
        <DialogClose render={<Button variant="outline" disabled={isPending} />}>
          Cancelar
        </DialogClose>
        <Button disabled={isPending} onClick={() => onConfirm(guest, extras)}>
          {isPending ? <Spinner aria-hidden /> : <LogIn />} Registrar ingreso
        </Button>
      </DialogFooter>
    </>
  )
}
