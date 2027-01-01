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

import { useDeleteParticipant } from '../../../hooks/useDeleteParticipant'
import { useNoticeForm } from '../../../hooks/useNoticeForm'
import type { NoticeFormValues, Participant } from '../../../types/participants.schemas'
import { NoticeFields } from './NoticeFields'

interface IDeleteParticipantDialogProps {
  participant: Participant | null
  onClose: () => void
  /** Con `deliveries.send` se puede avisar al invitado. */
  canSend: boolean
}

/** Confirmación antes de eliminar un invitado. */
export function DeleteParticipantDialog({
  participant,
  onClose,
  canSend,
}: IDeleteParticipantDialogProps) {
  const remove = useDeleteParticipant()

  const notice = useNoticeForm()

  const close = () => {
    onClose()
    notice.reset()
  }

  const onConfirm = ({ avisar }: NoticeFormValues) => {
    if (!participant) return
    remove.mutate({ participant, notify: avisar }, { onSuccess: close })
  }

  return (
    <AlertDialog
      open={participant !== null}
      // Con aviso puede tardar: mientras tanto no se cierra
      onOpenChange={(open) => !open && !remove.isPending && close()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar a "{participant?.nombre_visible}"?</AlertDialogTitle>
          <AlertDialogDescription>
            Dejará de aparecer en la lista y de recibir envíos, y su enlace de invitación dejará de
            funcionar. Su historial se conserva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {/* Con los datos retirados ya no tiene correo */}
        {canSend && !participant?.anonimizado && <NoticeFields form={notice} />}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={notice.handleSubmit(onConfirm)}
            disabled={remove.isPending}
          >
            {remove.isPending && <Spinner />} Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
