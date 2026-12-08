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

import { useDeleteParticipants } from '../../../hooks/useDeleteParticipants'
import { useNoticeForm } from '../../../hooks/useNoticeForm'
import type { NoticeFormValues } from '../../../types/participants.schemas'
import { NoticeFields } from './NoticeFields'

interface IDeleteParticipantsDialogProps {
  open: boolean
  ids: number[]
  onClose: () => void
  onDeleted: () => void
  /** Con `deliveries.send` se puede avisar a los invitados. */
  canSend: boolean
}

/** Confirmación antes de eliminar los participantes seleccionados. */
export function DeleteParticipantsDialog({
  open,
  ids,
  onClose,
  onDeleted,
  canSend,
}: IDeleteParticipantsDialogProps) {
  const removeMany = useDeleteParticipants()
  const count = ids.length

  const notice = useNoticeForm()

  const close = () => {
    onClose()
    notice.reset()
  }

  const onConfirm = ({ avisar, canal }: NoticeFormValues) => {
    removeMany.mutate(
      { ids, noticeChannel: avisar ? canal : undefined },
      {
        onSuccess: ({ interrupted }) => {
          // Si quedó a medias, los pendientes siguen seleccionados para reintentar
          if (!interrupted) onDeleted()
          close()
        },
      },
    )
  }

  return (
    <AlertDialog
      open={open}
      // Con aviso puede tardar: mientras tanto no se cierra
      onOpenChange={(next) => !next && !removeMany.isPending && close()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {count === 1 ? '¿Eliminar 1 participante?' : `¿Eliminar ${count} participantes?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Dejarán de aparecer en la lista y de recibir envíos, y su enlace de invitación dejará de
            funcionar. Su historial se conserva.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {canSend && <NoticeFields idPrefix="delete_many" form={notice} plural={count !== 1} />}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={removeMany.isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={notice.handleSubmit(onConfirm)}
            disabled={removeMany.isPending || count === 0}
          >
            {removeMany.isPending && <Spinner />} Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
