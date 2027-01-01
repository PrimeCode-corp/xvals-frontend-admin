import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Spinner } from '@/shared/components/ui/spinner'

import { useCancelInvitation } from '../../../hooks/useCancelInvitation'
import { useNoticeForm } from '../../../hooks/useNoticeForm'
import type { NoticeFormValues, Participant } from '../../../types/participants.schemas'
import { NoticeFields } from './NoticeFields'

interface ICancelInvitationDialogProps {
  participant: Participant | null
  onClose: () => void
  /** Con `deliveries.send` se puede avisar al invitado. */
  canSend: boolean
}

/** Confirmación antes de cancelar la invitación de un invitado. */
export function CancelInvitationDialog({
  participant,
  onClose,
  canSend,
}: ICancelInvitationDialogProps) {
  const cancel = useCancelInvitation()
  const notice = useNoticeForm()

  const close = () => {
    onClose()
    notice.reset()
  }

  const onConfirm = ({ avisar }: NoticeFormValues) => {
    if (!participant) return
    cancel.mutate({ participant, notify: avisar }, { onSuccess: close })
  }

  return (
    <AlertDialog
      open={participant !== null}
      // Con aviso puede tardar: mientras tanto no se cierra
      onOpenChange={(open) => !open && !cancel.isPending && close()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Cancelar la invitación de "{participant?.nombre_visible}"?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Su enlace dejará de funcionar y no recibirá más invitaciones. Seguirá en la lista como
            cancelado y podrás reactivar su invitación.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {/* Con los datos retirados ya no tiene correo */}
        {canSend && !participant?.anonimizado && <NoticeFields form={notice} />}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={cancel.isPending}>Volver</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={notice.handleSubmit(onConfirm)}
            disabled={cancel.isPending}
          >
            {cancel.isPending && <Spinner />} Cancelar invitación
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
