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

import { isAlreadyActive, useReactivateInvitation } from '../../../hooks/useReactivateInvitation'
import type { Participant } from '../../../types/participants.schemas'
import { isLinkRevoked } from '../../../utils/invitation-link'

interface IReactivateInvitationDialogProps {
  participant: Participant | null
  onClose: () => void
}

/** Confirmación antes de reactivar una invitación cancelada o anulada. */
export function ReactivateInvitationDialog({
  participant,
  onClose,
}: IReactivateInvitationDialogProps) {
  const reactivate = useReactivateInvitation()
  const isRevoked = participant !== null && isLinkRevoked(participant)

  const onConfirm = () => {
    if (!participant) return
    reactivate.mutate(participant, {
      onSuccess: onClose,
      // Ya estaba reactivada: no queda nada que confirmar
      onError: (error) => isAlreadyActive(error) && onClose(),
    })
  }

  return (
    <AlertDialog
      open={participant !== null}
      onOpenChange={(open) => !open && !reactivate.isPending && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            ¿Reactivar la invitación de "{participant?.nombre_visible}"?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {participant?.anonimizado
              ? `${isRevoked ? 'Su estado y sus pases no cambian.' : 'Recuperará el estado y los pases que tenía antes de cancelarla.'} Su enlace seguirá sin funcionar, porque sus datos se retiraron.`
              : isRevoked
                ? 'Su enlace volverá a funcionar. Su estado y sus pases no cambian.'
                : 'Su enlace volverá a funcionar y recuperará el estado y los pases que tenía antes de cancelarla.'}{' '}
            No se le envía ningún mensaje.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={reactivate.isPending}>Volver</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} disabled={reactivate.isPending}>
            {reactivate.isPending && <Spinner />} Reactivar invitación
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
