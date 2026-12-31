import { CircleCheck, Hand, MessageCircle, TriangleAlert } from 'lucide-react'

import { LinksUnavailableNotice, useLinksUnavailableReason } from '@/modules/events'
import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { Spinner } from '@/shared/components/ui/spinner'

import { useManualInvitation, useMarkManualInvitation } from '../../../hooks/useManualInvitation'
import type { Participant } from '../../../types/participants.schemas'
import { describeManualInvitation } from '../../../utils/manual-invitation'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

interface IManualInvitationDialogProps {
  participant: Participant | null
  onClose: () => void
}

/**
 * Invitar a mano: abre WhatsApp en el dispositivo de quien opera con el mensaje escrito y, cuando
 * esa persona dice que lo envió, lo registra. El panel no puede comprobar el envío.
 */
export function ManualInvitationDialog({ participant, onClose }: IManualInvitationDialogProps) {
  // Sin invitación web no hay mensaje que preparar; si la retiran con el diálogo abierto, se quita
  const isUnavailable = useLinksUnavailableReason() !== null
  const { data, error, isPending } = useManualInvitation(
    isUnavailable ? null : (participant?.id ?? null),
  )
  const mark = useMarkManualInvitation()
  const previous = participant?.invitacion_manual

  return (
    <Dialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialogWide}>
        <DialogHeading
          icon={Hand}
          title="Invitar por WhatsApp"
          description={participant?.nombre_visible ?? ''}
        />
        <div className={styles.manual}>
          <LinksUnavailableNotice />
          {previous && (
            <Callout tone="info" icon={CircleCheck}>
              {describeManualInvitation(previous)}
            </Callout>
          )}
          {isUnavailable ? null : error ? (
            <Callout tone="danger" icon={TriangleAlert} title="No se puede invitar por WhatsApp">
              {getErrorMessage(error)}
            </Callout>
          ) : isPending ? (
            <p className={styles.enrollStatus}>
              <Spinner aria-hidden /> Preparando el mensaje…
            </p>
          ) : (
            <>
              <p className={styles.manualHint}>
                El mensaje se envía desde tu propio WhatsApp al +{data.telefono}. Revísalo y envíalo
                allí.
              </p>
              <p className={styles.manualText} aria-label="Mensaje">
                {data.texto}
              </p>
              <p className={styles.manualHint}>
                Cuando lo hayas enviado, vuelve y márcalo. La marca no se puede deshacer y no
                comprueba que haya llegado.
              </p>
            </>
          )}
        </div>
        {data && participant && !isUnavailable && (
          <DialogFooter className={styles.dialogFooter}>
            <Button
              variant="outline"
              disabled={mark.isPending}
              onClick={() => mark.mutate(participant, { onSuccess: onClose })}
            >
              {mark.isPending ? <Spinner /> : <CircleCheck />} Ya la envié: marcar
            </Button>
            <Button
              variant="whatsapp"
              nativeButton={false}
              render={<a href={data.url} target="_blank" rel="noopener noreferrer" />}
            >
              <MessageCircle /> Abrir WhatsApp
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
