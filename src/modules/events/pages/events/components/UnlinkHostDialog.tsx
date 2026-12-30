import { CircleAlert } from 'lucide-react'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'

import { useUpdateEvent } from '../../../hooks/useEventMutations'
import type { QuinceEvent } from '../../../types/events.schemas'
import { isEventNotFound } from '../../../utils/event-errors'
import { toastOutdatedEvent } from '../../../utils/event-toasts'

interface IUnlinkHostDialogProps {
  event: QuinceEvent
  onClose: () => void
}

/** Confirma quitar al anfitrión del evento. */
export function UnlinkHostDialog({ event, onClose }: IUnlinkHostDialogProps) {
  const update = useUpdateEvent()
  const host = event.anfitrion?.name

  const onConfirm = () =>
    update.mutate(
      { id: event.id, changes: { anfitrion_id: null } },
      {
        onSuccess: () => {
          toast.success(`${host} ya no es anfitrión de este quinceaños.`)
          onClose()
        },
        onError: (error) => {
          if (!isEventNotFound(error)) return
          toastOutdatedEvent(error)
          onClose()
        },
      },
    )

  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Desvincular a {host}?</AlertDialogTitle>
          <AlertDialogDescription>
            Dejará de ver este quinceaños y sus invitados. Su cuenta no se elimina.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {update.isError && (
          <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(update.error)} />
        )}

        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button variant="destructive" onClick={onConfirm} disabled={update.isPending}>
            {update.isPending && <Spinner aria-hidden />}
            Desvincular
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
