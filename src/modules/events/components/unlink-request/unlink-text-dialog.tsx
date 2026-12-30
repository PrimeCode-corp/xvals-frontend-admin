import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Info } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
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
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'
import { Textarea } from '@/shared/components/ui/textarea'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { type UnlinkRequestStep, useUnlinkRequest } from '../../hooks/useEventMutations'
import {
  getUnlinkTextFormSchema,
  MAX_UNLINK_TEXT_LENGTH,
  type QuinceEvent,
  type UnlinkTextFormValues,
} from '../../types/events.schemas'
import { isOutdatedEventError } from '../../utils/event-errors'
import { toastOutdatedEvent } from '../../utils/event-toasts'
import { unlinkNames } from '../../utils/unlink-request'
import { unlinkRequestStyles as styles } from './unlink-request.styles'

interface IStepTexts {
  title: string
  description: string
  /** Lo que conviene saber antes de enviarlo. */
  note?: { title: string; text: string }
  label: string
  /** Campo de la API, para marcar su error. */
  field: string
  submit: string
  done: string
}

function textsFor(step: UnlinkRequestStep, event: QuinceEvent): IStepTexts {
  const { planner, host } = unlinkNames(event)
  switch (step) {
    case 'request':
      return {
        title: 'Solicitar desvinculación',
        description: `Le pediremos a ${planner} dejar de compartir contigo el quinceaños de ${quinceaneraFullName(event.nombre_quinceanera)}.`,
        note: {
          title: 'Enviarla no te desvincula',
          text: `${planner} tiene que aceptarla. Si la acepta, el quinceaños queda contigo: podrás editarlo, configurarlo y eliminarlo, pero no enviar correos a los invitados. Si no te responde o la rechaza, podrás reportarlo a los administradores.`,
        },
        label: 'Motivo',
        field: 'motivo',
        submit: 'Enviar solicitud',
        done: `Enviamos tu solicitud a ${planner}.`,
      }
    case 'report':
      return {
        title: 'Reportar a los administradores',
        description: `Verán tu solicitud, la respuesta de ${planner} si la hubo y lo que escribas aquí, y decidirán ellos.`,
        note: {
          title: 'Solo puedes reportarla una vez',
          text: `${planner} sabrá que la reportaste, pero no verá este texto.`,
        },
        label: 'Qué pasó',
        field: 'reporte',
        submit: 'Reportar',
        done: 'Reportamos tu solicitud a los administradores.',
      }
    case 'reject':
      return {
        title: 'Rechazar la solicitud',
        description: `${host} verá tu respuesta. Seguirán compartiendo el quinceaños.`,
        label: 'Respuesta',
        field: 'respuesta',
        submit: 'Rechazar solicitud',
        done: `Rechazaste la solicitud de ${host}.`,
      }
  }
}

interface IUnlinkTextDialogProps {
  step: UnlinkRequestStep
  event: QuinceEvent
  onClose: () => void
}

/** Pedir la desvinculación, reportarla o rechazarla: cada paso lleva un texto. */
export function UnlinkTextDialog({ step, event, onClose }: IUnlinkTextDialogProps) {
  const send = useUnlinkRequest()
  const texts = textsFor(step, event)
  const required = step === 'reject'
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<UnlinkTextFormValues>({
    resolver: zodResolver(getUnlinkTextFormSchema(required)),
    defaultValues: { texto: '' },
  })
  const length = useWatch({ control, name: 'texto' }).trim().length
  const fieldError = getNestedFieldErrors(send.error)[texts.field]

  const onSubmit = async ({ texto }: UnlinkTextFormValues) => {
    try {
      await send.mutateAsync({ id: event.id, step, text: texto })
    } catch (error) {
      if (isOutdatedEventError(error)) {
        toastOutdatedEvent(error)
        onClose()
        return
      }
      const message = getNestedFieldErrors(error)[texts.field]
      if (message) setError('texto', { message }, { shouldFocus: true })
      return
    }
    toast.success(texts.done)
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !send.isPending && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{texts.title}</DialogTitle>
          <DialogDescription>{texts.description}</DialogDescription>
        </DialogHeader>

        <form
          noValidate
          className={styles.form}
          onSubmit={(submitted) => void handleSubmit(onSubmit)(submitted)}
        >
          {texts.note && (
            <Callout tone="info" icon={Info} title={texts.note.title}>
              {texts.note.text}
            </Callout>
          )}

          <Field data-invalid={!!errors.texto}>
            <FieldLabel htmlFor="unlink_text">{texts.label}</FieldLabel>
            <Textarea
              id="unlink_text"
              rows={4}
              aria-invalid={!!errors.texto}
              aria-describedby="unlink_text_help"
              {...register('texto')}
            />
            <FieldDescription id="unlink_text_help" className={styles.textHelp}>
              <span>{required ? 'Obligatoria' : 'Opcional'}</span>
              <span>
                {length}/{MAX_UNLINK_TEXT_LENGTH}
              </span>
            </FieldDescription>
            <FieldError errors={[errors.texto]} />
          </Field>

          {send.isError && !fieldError && (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(send.error)} />
          )}

          <DialogFooter>
            <DialogClose
              disabled={send.isPending}
              render={<Button type="button" variant="outline" />}
            >
              Cancelar
            </DialogClose>
            <Button
              type="submit"
              variant={required ? 'destructive' : 'default'}
              disabled={send.isPending}
            >
              {send.isPending && <Spinner aria-hidden />}
              {texts.submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
