import { History } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/shared/api-client'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent } from '@/shared/components/ui/dialog'
import { Spinner } from '@/shared/components/ui/spinner'
import { cn } from '@/shared/utils/cn'
import { formatDateTime } from '@/shared/utils/format-date'

import { useParticipantResponses } from '../../../hooks/useParticipantResponses'
import { useRestoreResponse } from '../../../hooks/useRestoreResponse'
import type { Participant, ParticipantResponse } from '../../../types/participants.schemas'
import { countErasableCompanions, erasedCompanionsText } from '../../../utils/companions'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

const CHANNEL_LABELS: Record<string, string> = {
  correo: 'Correo',
  email: 'Correo',
  whatsapp: 'WhatsApp',
  waba: 'WhatsApp',
}

const channelLabel = (channel: string) => CHANNEL_LABELS[channel] ?? channel

/** "Titular" o "Tutor: nombre · DNI … · parentesco". */
function authorization(r: ParticipantResponse): string {
  if (r.consentimiento === 'on') return 'Titular'
  if (r.consentimiento === 'tutor') {
    const parts = [r.tutor_nombre, r.tutor_dni && `DNI ${r.tutor_dni}`, r.tutor_parentesco].filter(
      Boolean,
    )
    return parts.length ? `Tutor: ${parts.join(' · ')}` : 'Tutor'
  }
  return 'Sin autorización'
}

/** Canal con el que verificó su código, o quién registró su inscripción desde el panel. */
function verification(r: ParticipantResponse): string {
  if (r.verificado_por === 'panel') {
    return r.registrado_por
      ? `Inscrito desde el panel por ${r.registrado_por}`
      : 'Inscrito desde el panel'
  }
  return r.verificado_por ? channelLabel(r.verificado_por) : '—'
}

function confirmation(r: ParticipantResponse): string {
  if (!r.canal_confirmacion) return 'No se envió'
  const sent =
    r.confirmacion_enviada === true
      ? ' (enviada)'
      : r.confirmacion_enviada === false
        ? ' (no enviada)'
        : ''
  return `${channelLabel(r.canal_confirmacion)}${sent}`
}

interface IResponseHistoryDialogProps {
  participant: Participant | null
  onClose: () => void
}

/**
 * Historial de respuestas del invitado, de la más reciente a la más antigua. La vigente decide su
 * estado; cualquier otra se puede restaurar (reemplaza a la vigente).
 */
export function ResponseHistoryDialog({ participant, onClose }: IResponseHistoryDialogProps) {
  const responses = useParticipantResponses(participant?.id ?? null)
  const restore = useRestoreResponse()
  // Respuesta con la confirmación de "Restaurar" abierta
  const [confirmingId, setConfirmingId] = useState<number | null>(null)

  const erasable = participant ? countErasableCompanions(participant) : 0

  const close = () => {
    onClose()
    setConfirmingId(null)
  }

  const onRestore = (responseId: number) => {
    if (!participant) return
    restore.mutate(
      { participantId: participant.id, responseId },
      { onSuccess: () => setConfirmingId(null) },
    )
  }

  return (
    <Dialog open={participant !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className={styles.dialogLarge}>
        {participant && (
          <>
            <DialogHeading
              icon={History}
              title="Historial de respuestas"
              description={participant.nombre_visible}
            />

            {responses.isPending ? (
              <p className={styles.historyStatus}>
                <Spinner /> Cargando historial…
              </p>
            ) : responses.isError ? (
              <p className={styles.historyStatus}>{getErrorMessage(responses.error)}</p>
            ) : responses.data.length === 0 ? (
              <p className={styles.historyStatus}>Aún no tiene respuestas.</p>
            ) : (
              <ol className={styles.historyList} aria-label="Respuestas">
                {responses.data.map((r) => (
                  <li key={r.id} className={styles.historyItem}>
                    <div className={styles.historyHead}>
                      <span className={styles.title}>{formatDateTime(r.creado_en)}</span>
                      <ToneBadge tone={r.asistencia === 'si' ? 'success' : 'danger'} size="sm">
                        {r.asistencia === 'si' ? 'Asistirá' : 'No asistirá'}
                      </ToneBadge>
                      {r.vigente && (
                        <ToneBadge tone="primary" size="sm">
                          Vigente
                        </ToneBadge>
                      )}
                      {!r.vigente &&
                        participant.estado !== 'cancelado' &&
                        confirmingId !== r.id && (
                          <Button
                            variant="outline"
                            size="sm"
                            className={styles.historyAction}
                            disabled={restore.isPending}
                            onClick={() => setConfirmingId(r.id)}
                          >
                            Restaurar
                          </Button>
                        )}
                    </div>

                    {confirmingId === r.id && (
                      <div className={styles.historyConfirm} role="group" aria-label="Confirmar">
                        <span>
                          ¿Restaurar esta respuesta? Reemplazará a la vigente.{' '}
                          {r.asistencia === 'no' && erasable > 0 && erasedCompanionsText(erasable)}
                        </span>
                        <Button
                          size="sm"
                          disabled={restore.isPending}
                          onClick={() => onRestore(r.id)}
                        >
                          {restore.isPending && <Spinner />} Sí, restaurar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={restore.isPending}
                          onClick={() => setConfirmingId(null)}
                        >
                          Cancelar
                        </Button>
                      </div>
                    )}

                    <div className={styles.detailGrid}>
                      <HistoryDetail label="Edad" value={r.edad != null ? `${r.edad} años` : '—'} />
                      {/* `null`: pregunta inactiva en Ajustes */}
                      {r.alergias !== null && r.alergias !== undefined && (
                        <HistoryDetail label="Alergias" value={r.alergias || '—'} />
                      )}
                      <HistoryDetail label="Autorización" value={authorization(r)} />
                      <HistoryDetail label="Verificación" value={verification(r)} />
                      <HistoryDetail label="Confirmación" value={confirmation(r)} />
                      {r.mensaje !== null && r.mensaje !== undefined && (
                        <HistoryDetail label="Mensaje" value={r.mensaje || '—'} wide />
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function HistoryDetail({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn(styles.detailItem, wide && styles.historyWide)}>
      <span className={styles.detailLabel}>{label}</span>
      <span className={styles.detailValue}>{value}</span>
    </div>
  )
}
