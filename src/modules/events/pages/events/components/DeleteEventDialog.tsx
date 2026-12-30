import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useAccount } from '@/modules/security'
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
import { Field, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import { countLabel } from '@/shared/utils/count-label'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { EVENT_ERROR_REASONS } from '../../../constants/events.constants'
import { useDeleteEvent } from '../../../hooks/useEventMutations'
import {
  type DeleteEventFormValues,
  getDeleteEventFormSchema,
  type QuinceEvent,
} from '../../../types/events.schemas'
import { hasEventReason, isEventNotFound } from '../../../utils/event-errors'
import { toastOutdatedEvent } from '../../../utils/event-toasts'
import { eventsStyles as styles } from '../events.styles'

interface IDeleteEventDialogProps {
  event: QuinceEvent
  onClose: () => void
}

/** Confirma el borrado. Con invitados, hay que escribir el nombre de la quinceañera. */
export function DeleteEventDialog({ event, onClose }: IDeleteEventDialogProps) {
  const remove = useDeleteEvent()
  const canRestore = useAccount().data?.puede_restaurar_eventos ?? false
  const name = quinceaneraFullName(event.nombre_quinceanera)
  const guests = event.total_invitados
  const hasGuests = guests > 0

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DeleteEventFormValues>({
    resolver: zodResolver(getDeleteEventFormSchema(name)),
    // Sin invitados no se pide: ya va escrito
    defaultValues: { nombre: hasGuests ? '' : name },
  })

  const onSubmit = () =>
    remove.mutate(event.id, {
      onSuccess: () => {
        toast.success(`Eliminamos el quinceaños de ${name}.`)
        onClose()
      },
      // Con la solicitud viva, o si ya no es suyo, no podrá eliminarlo: insistir aquí no sirve
      onError: (error) => {
        const hasRequest = hasEventReason(error, EVENT_ERROR_REASONS.HOST_REQUEST)
        if (!hasRequest && !isEventNotFound(error)) return
        toastOutdatedEvent(error, 'No se eliminó.')
        onClose()
      },
    })

  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar el quinceaños de {name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {hasGuests
                ? `El quinceaños y ${guests === 1 ? 'su' : 'sus'} ${countLabel(guests, 'invitado', 'invitados')} dejarán de verse en el panel, y los enlaces de invitación dejarán de abrir.`
                : 'Dejará de verse en el panel.'}{' '}
              {canRestore
                ? 'Podrás recuperarlo desde Eliminados.'
                : 'Solo el equipo de XVals puede recuperarlo.'}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {remove.isError && (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(remove.error)} />
          )}

          {hasGuests && (
            <Field data-invalid={!!errors.nombre}>
              <FieldLabel htmlFor="delete-event-name">Para confirmar, escribe {name}</FieldLabel>
              <Input
                id="delete-event-name"
                autoComplete="off"
                aria-invalid={!!errors.nombre}
                {...register('nombre')}
              />
              <FieldError errors={[errors.nombre]} />
            </Field>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={remove.isPending}>
              {remove.isPending && <Spinner aria-hidden />}
              Eliminar
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
