import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Gift, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage, getNestedFieldErrors } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { CopyReferenceButton } from '@/shared/components/reference-tag'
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
import {
  FieldDescription,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'

import { EVENT_ERROR_REASONS, GIFT_MODES } from '../../../constants/events.constants'
import { useCreateEvent, useUpdateEvent } from '../../../hooks/useEventMutations'
import {
  type EventFormValues,
  getEventFormSchema,
  MAX_EVENT_NAME_LENGTH,
  type QuinceEvent,
} from '../../../types/events.schemas'
import { hasEventReason, isEventNotFound } from '../../../utils/event-errors'
import {
  timeZoneOptions,
  toEventChanges,
  toEventFormValues,
  toEventRequest,
} from '../../../utils/event-form'
import { toastOutdatedEvent } from '../../../utils/event-toasts'
import { eventsStyles as styles } from '../events.styles'
import { EventFormField } from './EventFormField'

// En el orden en que se ven: el foco va al primero con error
const FIELDS = [
  'nombre_quinceanera',
  'fecha',
  'hora',
  'zona_horaria',
  'codigo_vestimenta',
  'lugar_nombre',
  'lugar_direccion',
  'lugar_maps_url',
  'lugar_referencia',
  'lugar_referencia_maps_url',
  'nombre_completo_quinceanera',
  'padres',
  'padrinos',
  'regalo_modo',
  'regalo_texto',
  'yape_titular',
  'yape_numero',
] as const satisfies readonly (keyof EventFormValues)[]

const MAPS_PLACEHOLDER = 'https://maps.app.goo.gl/…'

/** El error general va arriba y el botón de guardar está siempre a la vista: lo trae a la pantalla. */
const revealError = (node: HTMLDivElement | null) => node?.scrollIntoView?.({ block: 'nearest' })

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

  // Los datos con los que se abrió, aunque la lista se refresque mientras se edita
  const [initial] = useState(() => toEventFormValues(event))
  const form = useForm<EventFormValues>({
    resolver: zodResolver(getEventFormSchema(initial)),
    defaultValues: initial,
  })
  const giftMode = useWatch({ control: form.control, name: 'regalo_modo' })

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
      form.setError(field, { message: fieldErrors[field] }, { shouldFocus: !applied })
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
    if (event) {
      update.mutate(
        { id: event.id, changes: toEventChanges(initial, values) },
        {
          onSuccess: () => {
            toast.success('Quinceaños actualizado.')
            onClose()
          },
          onError,
        },
      )
    } else {
      create.mutate(toEventRequest(values), {
        onSuccess: (created) => {
          toast.success(`Creamos el quinceaños de ${created.nombre_quinceanera}.`)
          onCreated(created)
        },
        onError,
      })
    }
  }

  return (
    // Un clic fuera no lo cierra: es largo y se perdería lo escrito
    <Dialog open disablePointerDismissal onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialog}>
        <form noValidate className={styles.dialogForm} onSubmit={form.handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>{event ? 'Editar quinceaños' : 'Nuevo quinceaños'}</DialogTitle>
            <DialogDescription>
              Solo el nombre es obligatorio. El resto lo puedes completar después; los invitados lo
              ven en su invitación.
            </DialogDescription>
          </DialogHeader>

          {generalError && (
            <div ref={revealError}>
              <Callout tone="danger" icon={CircleAlert} title={generalError.title}>
                {generalError.detail}
              </Callout>
            </div>
          )}

          <FieldGroup className={styles.formFields}>
            <EventFormField
              form={form}
              name="nombre_quinceanera"
              label="Nombre de la quinceañera"
              autoFocus
              autoComplete="off"
              maxLength={MAX_EVENT_NAME_LENGTH}
            />
            <div className={styles.formRow}>
              <EventFormField form={form} name="fecha" label="Fecha" type="date" />
              <EventFormField form={form} name="hora" label="Hora" type="time" />
            </div>
            <div className={styles.formRow}>
              <EventFormField
                form={form}
                name="zona_horaria"
                label="Zona horaria"
                options={timeZoneOptions(initial.zona_horaria)}
              />
              <EventFormField form={form} name="codigo_vestimenta" label="Código de vestimenta" />
            </div>

            <FieldSeparator />
            <FieldSet className={styles.formSection}>
              <FieldLegend className={styles.formLegend}>Lugar y cómo llegar</FieldLegend>
              <FieldDescription>
                Lo ve cualquiera que tenga el enlace de una invitación, sin verificar su código.
              </FieldDescription>
              <EventFormField form={form} name="lugar_nombre" label="Lugar" />
              <EventFormField form={form} name="lugar_direccion" label="Dirección" />
              <EventFormField
                form={form}
                name="lugar_maps_url"
                label="Enlace del mapa"
                type="url"
                placeholder={MAPS_PLACEHOLDER}
              />
              <EventFormField
                form={form}
                name="lugar_referencia"
                label="Referencia"
                placeholder="Frente al parque, portón blanco"
              />
              <EventFormField
                form={form}
                name="lugar_referencia_maps_url"
                label="Enlace del mapa de la referencia"
                type="url"
                placeholder={MAPS_PLACEHOLDER}
              />
            </FieldSet>

            <FieldSeparator />
            <FieldSet className={styles.formSection}>
              <FieldLegend className={styles.formLegend}>Familia</FieldLegend>
              <FieldDescription>
                También lo ve cualquiera que tenga el enlace de una invitación.
              </FieldDescription>
              <EventFormField
                form={form}
                name="nombre_completo_quinceanera"
                label="Nombre completo de la quinceañera"
                autoComplete="off"
                description="Si lo dejas vacío, la tarjeta usa el nombre de arriba."
              />
              <div className={styles.formRow}>
                <EventFormField form={form} name="padres" label="Padres" multiline />
                <EventFormField form={form} name="padrinos" label="Padrinos" multiline />
              </div>
            </FieldSet>

            <FieldSeparator />
            <FieldSet className={styles.formSection}>
              <FieldLegend className={styles.formLegend}>Regalo</FieldLegend>
              <Callout
                icon={Gift}
                title={
                  giftMode === 'ninguno'
                    ? 'Con "Sin regalo", el invitado no ve nada de esta sección'
                    : 'Escribe un texto o un número de Yape: el modo solo no muestra nada'
                }
              >
                {giftMode === 'ninguno'
                  ? 'Lo que escribas aquí se guarda, pero no aparece en su invitación.'
                  : 'El invitado lo ve recién después de verificar su código.'}
              </Callout>
              <EventFormField form={form} name="regalo_modo" label="Modo" options={GIFT_MODES} />
              <EventFormField form={form} name="regalo_texto" label="Texto del regalo" multiline />
              <div className={styles.formRow}>
                <EventFormField
                  form={form}
                  name="yape_titular"
                  label="Titular del Yape"
                  autoComplete="off"
                  deps={['yape_numero']}
                />
                <EventFormField
                  form={form}
                  name="yape_numero"
                  label="Número de Yape"
                  type="tel"
                  autoComplete="off"
                  placeholder="987 654 321"
                />
              </div>
            </FieldSet>
          </FieldGroup>

          {/* No solo "Referencia": así se llama el campo de cómo llegar */}
          {event?.referencia && (
            <p className={styles.reference}>
              Referencia del quinceaños: <code>{event.referencia}</code>
              <CopyReferenceButton reference={event.referencia} />
            </p>
          )}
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
