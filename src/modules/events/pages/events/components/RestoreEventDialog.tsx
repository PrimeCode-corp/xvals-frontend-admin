import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useUsers } from '@/modules/security'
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

import { EVENT_ERROR_REASONS } from '../../../constants/events.constants'
import { useRestoreEvent } from '../../../hooks/useEventMutations'
import {
  type DeletedEvent,
  type EventPeopleFormValues,
  eventPeopleFormSchema,
  type RestoreEventRequest,
} from '../../../types/events.schemas'
import { hasEventReason } from '../../../utils/event-errors'
import { assignableHosts, assignablePlanners } from '../../../utils/event-people'
import { eventsStyles as styles } from '../events.styles'

type PersonField = keyof EventPeopleFormValues

/** Qué responsable impide restaurar el evento, según el error. */
function conflictingFields(error: unknown): PersonField[] {
  const has = (reason: Parameters<typeof hasEventReason>[1]) => hasEventReason(error, reason)
  const fieldErrors = getNestedFieldErrors(error)
  const fields: PersonField[] = []
  if (
    has(EVENT_ERROR_REASONS.LIMIT) ||
    has(EVENT_ERROR_REASONS.PLANNER_UNAVAILABLE) ||
    fieldErrors.planner_id
  ) {
    fields.push('planner_id')
  }
  if (
    has(EVENT_ERROR_REASONS.HOST_HAS_EVENT) ||
    has(EVENT_ERROR_REASONS.HOST_UNAVAILABLE) ||
    fieldErrors.anfitrion_id
  ) {
    fields.push('anfitrion_id')
  }
  return fields
}

interface IRestoreEventDialogProps {
  event: DeletedEvent
  onClose: () => void
}

/**
 * Restaura un evento con los responsables que tenía. Si alguno ya no puede tenerlo (409), se elige
 * a otra persona o a nadie.
 */
export function RestoreEventDialog({ event, onClose }: IRestoreEventDialogProps) {
  const restore = useRestoreEvent()
  const { data: users = [], isPending: isLoading, error: usersError } = useUsers()
  // Responsables que hay que volver a elegir
  const [toChoose, setToChoose] = useState<PersonField[]>([])
  const name = quinceaneraFullName(event.nombre_quinceanera)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EventPeopleFormValues>({
    resolver: zodResolver(eventPeopleFormSchema),
    defaultValues: { planner_id: '', anfitrion_id: '' },
  })

  const fields = [
    {
      name: 'planner_id' as const,
      label: 'Planner',
      none: 'Sin planner',
      people: assignablePlanners(users).filter(({ id }) => id !== event.planner?.id),
    },
    {
      name: 'anfitrion_id' as const,
      label: 'Anfitrión',
      none: 'Sin anfitrión',
      people: assignableHosts(users).filter(({ id }) => id !== event.anfitrion?.id),
    },
  ].filter((field) => toChoose.includes(field.name))

  const onSubmit = (values: EventPeopleFormValues) => {
    const people: RestoreEventRequest = {}
    for (const field of toChoose) people[field] = values[field] || null

    restore.mutate(
      { id: event.id, people },
      {
        onSuccess: () => {
          toast.success(`Restauramos el quinceaños de ${name}.`)
          onClose()
        },
        onError: (error) => {
          const conflicts = conflictingFields(error)
          setToChoose((current) => [...new Set([...current, ...conflicts])])
          const fieldErrors = getNestedFieldErrors(error)
          for (const field of conflicts) {
            if (fieldErrors[field]) setError(field, { message: fieldErrors[field] })
          }
        },
      },
    )
  }

  const people = [
    event.planner && `planner: ${event.planner.name}`,
    event.anfitrion && `anfitrión: ${event.anfitrion.name}`,
  ].filter(Boolean)
  const choosing = fields.length > 0

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Restaurar el quinceaños de {name}</DialogTitle>
            <DialogDescription>
              Volverá al panel con sus invitados y los mismos enlaces de invitación.{' '}
              {people.length > 0
                ? `Lo tenían a cargo: ${people.join(' y ')}.`
                : 'No tenía responsables.'}
            </DialogDescription>
          </DialogHeader>

          {restore.isError && (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(restore.error)}>
              {choosing && 'Elige a otra persona o restáuralo sin responsable.'}
            </Callout>
          )}
          {choosing && usersError && (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(usersError)}>
              Puedes restaurarlo sin responsable y asignarlo después.
            </Callout>
          )}

          {choosing && (
            <FieldGroup>
              {fields.map(({ name: field, label, none, people: options }) => (
                <Field key={field} data-invalid={!!errors[field]}>
                  <FieldLabel htmlFor={`restore-${field}`}>{label}</FieldLabel>
                  <NativeSelect
                    id={`restore-${field}`}
                    aria-invalid={!!errors[field]}
                    disabled={isLoading}
                    {...register(field)}
                  >
                    <NativeSelectOption value="">{none}</NativeSelectOption>
                    {options.map((person) => (
                      <NativeSelectOption key={person.id} value={person.id}>
                        {person.name}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  <FieldError errors={[errors[field]]} />
                </Field>
              ))}
            </FieldGroup>
          )}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={restore.isPending}>
              {restore.isPending ? <Spinner aria-hidden /> : <RotateCcw />}
              Restaurar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
