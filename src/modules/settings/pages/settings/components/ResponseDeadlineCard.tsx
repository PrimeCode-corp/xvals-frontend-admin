import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarCheck, CalendarX, Save, X } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { getNestedFieldErrors } from '@/shared/api-client'
import { ToneBadge } from '@/shared/components/tone-badge'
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
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'

import { useResponseDeadline } from '../../../hooks/useAppSettings'
import { useUpdateAppSettings } from '../../../hooks/useUpdateAppSettings'
import {
  type AppSettings,
  type ResponseDeadlineFormValues,
  responseDeadlineFormSchema,
} from '../../../types/settings.schemas'
import { isDeadlineInputPassed, toDeadlineInputValue } from '../../../utils/response-deadline'
import { settingsStyles as styles } from '../settings.styles'

const FIELD_ID = 'fecha_limite_respuesta'

const toFormValues = (settings: AppSettings): ResponseDeadlineFormValues => ({
  fecha_limite_respuesta: toDeadlineInputValue(settings.fecha_limite_respuesta),
})

/**
 * Fecha límite para que los invitados respondan desde su enlace. Se guarda aparte del resto de
 * Ajustes, con su propio botón. Una fecha ya pasada cierra las respuestas de inmediato: se confirma.
 */
export function ResponseDeadlineCard({ settings }: { settings: AppSettings }) {
  const update = useUpdateAppSettings()
  const deadline = useResponseDeadline()
  const [confirmPast, setConfirmPast] = useState<string | null>(null)

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isDirty },
  } = useForm<ResponseDeadlineFormValues>({
    resolver: zodResolver(responseDeadlineFormSchema),
    defaultValues: toFormValues(settings),
  })
  const hasValue = useWatch({ control, name: 'fecha_limite_respuesta' }) !== ''

  const save = (value: string) =>
    update.mutate(
      { fecha_limite_respuesta: value || null },
      {
        onSuccess: (saved) => {
          setConfirmPast(null)
          reset(toFormValues(saved))
          toast.success(
            saved.fecha_limite_respuesta ? 'Fecha límite guardada' : 'Fecha límite quitada',
          )
        },
        onError: (error) => {
          setConfirmPast(null)
          const message = getNestedFieldErrors(error).fecha_limite_respuesta
          if (message) setError('fecha_limite_respuesta', { message })
        },
      },
    )

  const onSubmit = ({ fecha_limite_respuesta: value }: ResponseDeadlineFormValues) => {
    if (isDeadlineInputPassed(value, settings.zona_horaria)) setConfirmPast(value)
    else save(value)
  }

  return (
    <Card className={styles.card}>
      <CardHeader className={styles.cardHeader}>
        <CardTitle>Plazo para responder</CardTitle>
        <CardDescription>
          Hasta cuándo pueden responder los invitados desde el enlace de su invitación.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Lo guardado: puede diferir de lo que se está editando */}
        <p className={styles.deadlineStatus}>
          {deadline.date === null ? (
            'Sin fecha límite: los invitados pueden responder en cualquier momento.'
          ) : deadline.closed ? (
            <>
              <ToneBadge tone="danger" icon={CalendarX} size="sm">
                Cerrado
              </ToneBadge>
              {`Cerró el ${deadline.date} (${deadline.zone}).`}
            </>
          ) : (
            <>
              <ToneBadge tone="success" icon={CalendarCheck} size="sm">
                Abierto
              </ToneBadge>
              {`Cierra el ${deadline.date} (${deadline.zone}).`}
            </>
          )}
        </p>

        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.fecha_limite_respuesta}>
              <FieldLabel htmlFor={FIELD_ID}>
                Fecha límite para responder ({deadline.zone})
              </FieldLabel>
              <div className={styles.deadlineRow}>
                <Input
                  id={FIELD_ID}
                  type="datetime-local"
                  className={styles.deadlineInput}
                  aria-invalid={!!errors.fecha_limite_respuesta}
                  {...register('fecha_limite_respuesta')}
                />
                {hasValue && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setValue('fecha_limite_respuesta', '', {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  >
                    <X /> Quitar fecha
                  </Button>
                )}
              </div>
              <FieldDescription>
                Después de esa fecha los invitados ya no pueden responder desde su enlace (ni que
                asistirán ni que no); quien ya respondió sigue viendo su confirmación. Desde el
                panel puedes seguir inscribiendo y cambiando estados. Déjala vacía para no poner
                límite.
              </FieldDescription>
              <FieldError errors={[errors.fecha_limite_respuesta]} />
            </Field>
          </FieldGroup>

          <div className={styles.actions}>
            <Button
              type="button"
              variant="outline"
              disabled={!isDirty || update.isPending}
              onClick={() => reset()}
            >
              Descartar
            </Button>
            <Button type="submit" disabled={!isDirty || update.isPending}>
              {update.isPending ? <Spinner /> : <Save />} Guardar fecha límite
            </Button>
          </div>
        </form>
      </CardContent>

      <AlertDialog
        open={confirmPast !== null}
        onOpenChange={(open) => !open && setConfirmPast(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar las respuestas ahora?</AlertDialogTitle>
            <AlertDialogDescription>
              La fecha elegida ya pasó: las respuestas se cerrarán de inmediato. Quienes aún no
              respondieron ya no podrán hacerlo desde su enlace; desde el panel puedes seguir
              inscribiéndolos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              disabled={update.isPending}
              onClick={() => confirmPast !== null && save(confirmPast)}
            >
              Cerrar las respuestas
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
