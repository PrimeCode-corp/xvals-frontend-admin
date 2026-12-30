import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { type ManagedUser, useUsers } from '@/modules/security'
import { getErrorMessage, getNestedFieldErrors } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'
import { Spinner } from '@/shared/components/ui/spinner'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { useUpdateEvent } from '../../../hooks/useEventMutations'
import {
  type EventPeopleFormValues,
  eventPeopleFormSchema,
  type QuinceEvent,
  type UpdateEventRequest,
} from '../../../types/events.schemas'
import { isEventNotFound } from '../../../utils/event-errors'
import { assignableHosts, assignablePlanners } from '../../../utils/event-people'
import { toastOutdatedEvent } from '../../../utils/event-toasts'
import { eventsStyles as styles } from '../events.styles'

type Person = Pick<ManagedUser, 'id' | 'name'>

/** Opciones del selector; quien está asignado aparece siempre, aunque ya no se pueda elegir. */
function withCurrent(people: Person[], current: Person | null): Person[] {
  if (!current || people.some(({ id }) => id === current.id)) return people
  return [current, ...people]
}

interface IAssignPeopleDialogProps {
  event: QuinceEvent
  onClose: () => void
}

/** Elige el planner y el anfitrión de un evento entre los usuarios que ya existen. */
export function AssignPeopleDialog({ event, onClose }: IAssignPeopleDialogProps) {
  const { data: users = [], isPending: isLoading, error: usersError } = useUsers()
  const update = useUpdateEvent()
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EventPeopleFormValues>({
    resolver: zodResolver(eventPeopleFormSchema),
    defaultValues: {
      planner_id: event.planner?.id ?? '',
      anfitrion_id: event.anfitrion?.id ?? '',
    },
  })

  const fields = [
    {
      name: 'planner_id' as const,
      label: 'Planner',
      none: 'Sin planner',
      allowed: event.permisos.asignar_planner,
      people: withCurrent(assignablePlanners(users), event.planner),
    },
    {
      name: 'anfitrion_id' as const,
      label: 'Anfitrión',
      none: 'Sin anfitrión',
      allowed: event.permisos.asignar_anfitrion,
      people: withCurrent(assignableHosts(users), event.anfitrion),
    },
  ].filter(({ allowed }) => allowed)

  const onSubmit = (values: EventPeopleFormValues) => {
    setGeneralError(null)
    // Solo lo que cambió: el resto podría no estar permitido
    const changes: UpdateEventRequest = {}
    if (values.planner_id !== (event.planner?.id ?? '')) {
      changes.planner_id = values.planner_id || null
    }
    if (values.anfitrion_id !== (event.anfitrion?.id ?? '')) {
      changes.anfitrion_id = values.anfitrion_id || null
    }
    if (Object.keys(changes).length === 0) return onClose()

    update.mutate(
      { id: event.id, changes },
      {
        onSuccess: () => {
          toast.success('Responsables actualizados.')
          onClose()
        },
        onError: (error) => {
          if (isEventNotFound(error)) {
            toastOutdatedEvent(error)
            return onClose()
          }
          const fieldErrors = getNestedFieldErrors(error)
          const failed = fields.filter(({ name }) => fieldErrors[name])
          for (const { name } of failed) setError(name, { message: fieldErrors[name] })
          if (failed.length === 0) setGeneralError(getErrorMessage(error))
        },
      },
    )
  }

  const errorTitle = generalError ?? (usersError && getErrorMessage(usersError))

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Asignar responsables</DialogTitle>
            <DialogDescription>
              Quién organiza el quinceaños de {quinceaneraFullName(event.nombre_quinceanera)}. Con
              un planner, el anfitrión no puede editar el evento ni sus ajustes.
            </DialogDescription>
          </DialogHeader>

          {errorTitle && <Callout tone="danger" icon={CircleAlert} title={errorTitle} />}

          {isLoading ? (
            <p className={styles.loading}>
              <Spinner aria-hidden /> Cargando usuarios…
            </p>
          ) : (
            <FieldGroup>
              {fields.map(({ name, label, none, people }) => (
                <Field key={name} data-invalid={!!errors[name]}>
                  <FieldLabel htmlFor={`event-${name}`}>{label}</FieldLabel>
                  <NativeSelect
                    id={`event-${name}`}
                    aria-invalid={!!errors[name]}
                    {...register(name)}
                  >
                    <NativeSelectOption value="">{none}</NativeSelectOption>
                    {people.map((person) => (
                      <NativeSelectOption key={person.id} value={person.id}>
                        {person.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <FieldError errors={[errors[name]]} />
                </Field>
              ))}
            </FieldGroup>
          )}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={isLoading || !!usersError || update.isPending}>
              {update.isPending ? <Spinner aria-hidden /> : <Save />}
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
