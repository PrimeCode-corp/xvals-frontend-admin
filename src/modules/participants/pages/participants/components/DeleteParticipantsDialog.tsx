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

import { SendBatchProgress } from '../../../components/SendBatchProgress'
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

/** Confirmación antes de eliminar los participantes seleccionados y, con aviso, su avance. */
export function DeleteParticipantsDialog({
  open,
  ids,
  onClose,
  onDeleted,
  canSend,
}: IDeleteParticipantsDialogProps) {
  const form = useNoticeForm()

  const close = () => {
    onClose()
    form.reset()
  }

  const { remove, removeAndNotify, notice, deleted } = useDeleteParticipants({
    onDone: () => {
      onDeleted()
      close()
      notice.reset()
    },
  })
  const count = ids.length
  const isNotifying = notice.status === 'running' || notice.status === 'paused'
  const isBusy = remove.isPending || notice.status === 'running'

  const onConfirm = ({ avisar }: NoticeFormValues) =>
    avisar ? removeAndNotify(ids) : remove.mutate(ids)

  /** En pausa: ya están eliminados y los avisos que faltan se continúan desde Envíos. */
  const closePaused = () => {
    if (deleted !== null) onDeleted()
    close()
    notice.reset()
  }

  return (
    <AlertDialog
      open={open}
      // Con aviso puede tardar: mientras tanto no se cierra
      onOpenChange={(next) => !next && !isBusy && (isNotifying ? closePaused() : close())}
    >
      <AlertDialogContent>
        {isNotifying ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Avisando a los invitados</AlertDialogTitle>
              <AlertDialogDescription>
                {deleted === null
                  ? 'Primero se eliminan y después se les avisa por correo.'
                  : `${deleted === 1 ? 'Se eliminó 1 participante' : `Se eliminaron ${deleted} participantes`}. Falta avisarles por correo.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <SendBatchProgress batch={notice} />
            {notice.status === 'paused' && (
              <AlertDialogFooter>
                <AlertDialogCancel>Cerrar</AlertDialogCancel>
              </AlertDialogFooter>
            )}
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {count === 1 ? '¿Eliminar 1 participante?' : `¿Eliminar ${count} participantes?`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                Dejarán de aparecer en la lista y de recibir envíos, y su enlace de invitación
                dejará de funcionar. Su historial se conserva.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {canSend && <NoticeFields form={form} plural={count !== 1} />}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isBusy}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={form.handleSubmit(onConfirm)}
                disabled={isBusy || count === 0}
              >
                {isBusy && <Spinner />} Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
