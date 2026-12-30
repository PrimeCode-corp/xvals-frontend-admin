import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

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
import { Input } from '@/shared/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'
import { Spinner } from '@/shared/components/ui/spinner'

import { EVENT_ERROR_REASONS } from '../../../constants/events.constants'
import { useCreateEvent, useUpdateEvent } from '../../../hooks/useEventMutations'
import {
  type EventFormValues,
  eventFormSchema,
  MAX_EVENT_NAME_LENGTH,
  type QuinceEvent,
} from '../../../types/events.schemas'
import { hasEventReason, isEventNotFound } from '../../../utils/event-errors'
import { timeZoneOptions, toEventFormValues, toEventRequest } from '../../../utils/event-form'
import { toastOutdatedEvent } from '../../../utils/event-toasts'
import { eventsStyles as styles } from '../events.styles'

const FIELDS = [
  'nombre_quinceanera',
  'fecha',
  'hora',
  'zona_horaria',
  'lugar_nombre',
  'lugar_direccion',
  'lugar_maps_url',
  'codigo_vestimenta',
] as const

interface IEventFormDialogProps {
  /** Evento a editar; `null`, uno nuevo. */
  event: QuinceEvent | null
  onClose: () => void
  onCreated: (event: QuinceEvent) => void
}

/** Alta y edición de un evento. Se monta al abrirse. */
export function EventFormDialog({ event, onClose, onCreated }: IEventFormDialogProps) {
  const create = useCreateEvent()
  const update = useUpdateEvent()
  const isPending = create.isPending || update.isPending
  // Error del servidor que no corresponde a un campo
  const [generalError, setGeneralError] = useState<{ title: string; detail?: string } | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: toEventFormValues(event),
  })

  const onError = (error: unknown) => {
    // Ya no es suyo o lo eliminaron: no hay nada que editar
    if (isEventNotFound(error)) {
      toastOutdatedEvent(error)
      return onClose()
    }
    const fieldErrors = getNestedFieldErrors(error)
    let applied = false
    for (const field of FIELDS) {
      if (!fieldErrors[field]) continue
      setError(field, { message: fieldErrors[field] }, { shouldFocus: !applied })
      applied = true
    }
    if (applied) return
    const message = getErrorMessage(error)
    setGeneralError(
      hasEventReason(error, EVENT_ERROR_REASONS.LIMIT)
        ? { title: 'Llegaste al límite de quinceaños', detail: message }
        : { title: message },
    )
  }

  const onSubmit = (values: EventFormValues) => {
    setGeneralError(null)
    const payload = toEventRequest(values)
    if (event) {
      update.mutate(
        { id: event.id, changes: payload },
        {
          onSuccess: () => {
            toast.success('Quinceaños actualizado.')
            onClose()
          },
          onError,
        },
      )
    } else {
      create.mutate(payload, {
        onSuccess: (created) => {
          toast.success(`Creamos el quinceaños de ${created.nombre_quinceanera}.`)
          onCreated(created)
        },
        onError,
      })
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialog}>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>{event ? 'Editar quinceaños' : 'Nuevo quinceaños'}</DialogTitle>
            <DialogDescription>
              Solo el nombre es obligatorio. El resto lo puedes completar después; los invitados lo
              ven en su invitación.
            </DialogDescription>
          </DialogHeader>

          {generalError && (
            <Callout tone="danger" icon={CircleAlert} title={generalError.title}>
              {generalError.detail}
            </Callout>
          )}

          <FieldGroup>
            <Field data-invalid={!!errors.nombre_quinceanera}>
              <FieldLabel htmlFor="event-nombre">Nombre de la quinceañera</FieldLabel>
              <Input
                id="event-nombre"
                autoFocus
                autoComplete="off"
                maxLength={MAX_EVENT_NAME_LENGTH}
                aria-invalid={!!errors.nombre_quinceanera}
                {...register('nombre_quinceanera')}
              />
              <FieldError errors={[errors.nombre_quinceanera]} />
            </Field>

            <div className={styles.formRow}>
              <Field data-invalid={!!errors.fecha}>
                <FieldLabel htmlFor="event-fecha">Fecha</FieldLabel>
                <Input
                  id="event-fecha"
                  type="date"
                  aria-invalid={!!errors.fecha}
                  {...register('fecha')}
                />
                <FieldError errors={[errors.fecha]} />
              </Field>
              <Field data-invalid={!!errors.hora}>
                <FieldLabel htmlFor="event-hora">Hora</FieldLabel>
                <Input
                  id="event-hora"
                  type="time"
                  aria-invalid={!!errors.hora}
                  {...register('hora')}
                />
                <FieldError errors={[errors.hora]} />
              </Field>
            </div>

            <div className={styles.formRow}>
              <Field data-invalid={!!errors.zona_horaria}>
                <FieldLabel htmlFor="event-zona">Zona horaria</FieldLabel>
                <NativeSelect
                  id="event-zona"
                  aria-invalid={!!errors.zona_horaria}
                  {...register('zona_horaria')}
                >
                  {timeZoneOptions(toEventFormValues(event).zona_horaria).map(
                    ({ value, label }) => (
                      <NativeSelectOption key={value} value={value}>
                        {label}
                      </NativeSelectOption>
                    ),
                  )}
                </NativeSelect>
                <FieldError errors={[errors.zona_horaria]} />
              </Field>
              <Field data-invalid={!!errors.codigo_vestimenta}>
                <FieldLabel htmlFor="event-vestimenta">Código de vestimenta</FieldLabel>
                <Input
                  id="event-vestimenta"
                  aria-invalid={!!errors.codigo_vestimenta}
                  {...register('codigo_vestimenta')}
                />
                <FieldError errors={[errors.codigo_vestimenta]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.lugar_nombre}>
              <FieldLabel htmlFor="event-lugar">Lugar</FieldLabel>
              <Input
                id="event-lugar"
                aria-invalid={!!errors.lugar_nombre}
                {...register('lugar_nombre')}
              />
              <FieldError errors={[errors.lugar_nombre]} />
            </Field>
            <Field data-invalid={!!errors.lugar_direccion}>
              <FieldLabel htmlFor="event-direccion">Dirección</FieldLabel>
              <Input
                id="event-direccion"
                aria-invalid={!!errors.lugar_direccion}
                {...register('lugar_direccion')}
              />
              <FieldError errors={[errors.lugar_direccion]} />
            </Field>
            <Field data-invalid={!!errors.lugar_maps_url}>
              <FieldLabel htmlFor="event-mapa">Enlace del mapa</FieldLabel>
              <Input
                id="event-mapa"
                type="url"
                placeholder="https://maps.app.goo.gl/…"
                aria-invalid={!!errors.lugar_maps_url}
                {...register('lugar_maps_url')}
              />
              <FieldError errors={[errors.lugar_maps_url]} />
            </Field>
          </FieldGroup>

          {event?.uuid_publico && (
            <p className={styles.publicId}>
              Identificador público: <code>{event.uuid_publico}</code>
            </p>
          )}

          <DialogFooter>
            <DialogClose render={<Button variant="outline" disabled={isPending} />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Spinner aria-hidden /> : <Save />}
              {event ? 'Guardar cambios' : 'Crear quinceaños'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
