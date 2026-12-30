import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { formatDateTime } from '@/shared/utils/format-date'

import type { UnlinkRequestStep } from '../../hooks/useEventMutations'
import type { QuinceEvent } from '../../types/events.schemas'
import {
  describeUnlinkRequest,
  needsUnlinkAttention,
  unlinkNames,
} from '../../utils/unlink-request'
import { unlinkRequestStyles as styles } from './unlink-request.styles'

interface IUnlinkRequestDialogProps {
  event: QuinceEvent
  onClose: () => void
  onAction: (action: UnlinkRequestStep | 'unlink') => void
}

interface IEntry {
  label: string
  text: string | null | undefined
  /** Si se dejó en blanco. */
  empty: string
  date?: string | null
}

/** La solicitud completa: qué se escribió en cada paso y las acciones que permite `permisos`. */
export function UnlinkRequestDialog({ event, onClose, onAction }: IUnlinkRequestDialogProps) {
  const request = event.solicitud_desvinculacion
  const summary = describeUnlinkRequest(event)
  if (!request || !summary) return null

  const { permisos } = event
  const { planner } = unlinkNames(event)
  // Al planner no le llega el reporte (`null`): el resumen ya le dice que la reportaron
  const canSeeReport = request.reportada_en != null && request.reporte != null

  const entries: (IEntry | false)[] = [
    {
      label: 'Motivo de la solicitud',
      text: request.motivo,
      empty: 'No se indicó un motivo.',
      date: request.creado_en,
    },
    !!request.respuesta && {
      label: `Respuesta de ${planner}`,
      text: request.respuesta,
      empty: '',
      // La fecha es de la última respuesta: si después respondió el equipo, es la suya
      date: request.respuesta_equipo ? null : request.respondida_en,
    },
    canSeeReport && {
      label: 'Reporte a los administradores',
      text: request.reporte,
      empty: 'No se agregaron detalles.',
      date: request.reportada_en,
    },
    !!request.respuesta_equipo && {
      label: 'Respuesta de los administradores',
      text: request.respuesta_equipo,
      empty: '',
      date: request.respondida_en,
    },
  ]

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Solicitud de desvinculación</DialogTitle>
          <DialogDescription>
            {summary.title}. {summary.hint}
          </DialogDescription>
        </DialogHeader>

        <dl className={styles.entries}>
          {entries.map(
            (entry) =>
              entry && (
                <div key={entry.label}>
                  <dt className={styles.entryHead}>
                    <span className={styles.entryLabel}>{entry.label}</span>
                    {entry.date && (
                      <span className={styles.entryDate}>{formatDateTime(entry.date)}</span>
                    )}
                  </dt>
                  <dd className={entry.text ? styles.entryText : styles.entryEmpty}>
                    {entry.text || entry.empty}
                  </dd>
                </div>
              ),
          )}
        </dl>

        <DialogFooter>
          {permisos.solicitar_desvinculacion && (
            <Button variant="outline" onClick={() => onAction('request')}>
              Enviar otra solicitud
            </Button>
          )}
          {permisos.reportar_desvinculacion && (
            <Button onClick={() => onAction('report')}>Reportar a los administradores</Button>
          )}
          {permisos.rechazar_desvinculacion && (
            <Button variant="outline" onClick={() => onAction('reject')}>
              Rechazar
            </Button>
          )}
          {permisos.desvincular && needsUnlinkAttention(event) && (
            <Button onClick={() => onAction('unlink')}>Aceptar y desvincular</Button>
          )}
          {!permisos.solicitar_desvinculacion &&
            !permisos.reportar_desvinculacion &&
            !needsUnlinkAttention(event) && (
              <Button variant="outline" onClick={onClose}>
                Cerrar
              </Button>
            )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
