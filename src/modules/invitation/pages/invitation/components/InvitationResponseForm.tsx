import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorResponseData } from '@/shared/api-client'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { cn } from '@/shared/utils/cn'

import { useRespondInvitation } from '../../../hooks/useInvitation'
import {
  type Invitation,
  type InvitationFormValues,
  getInvitationFormSchema,
  type InvitationResponseRequest,
} from '../../../types/invitation.schemas'
import { calculateAge, todayIso } from '../../../utils/age'
import {
  keepDigits,
  mapBackendErrors,
  toConfirmRequest,
  toInvitationFormValues,
} from '../../../utils/invitation-form'
import { invitationStyles as styles } from '../invitation.styles'

const SUCCESS_MESSAGES = {
  confirmado: '¡Tu asistencia ha sido confirmada con éxito! Te esperamos con mucha alegría.',
  rechazado: 'Hemos registrado que no podrás asistir. ¡Muchas gracias por avisarnos!',
} as const

interface IInvitationResponseFormProps {
  token: string
  invitation: Invitation
}

/**
 * Confirmación de asistencia: pases, datos del titular, acompañantes, mensaje y consentimiento.
 * El DNI del titular no se pide: lo registra el anfitrión en el panel.
 */
export function InvitationResponseForm({ token, invitation }: IInvitationResponseFormProps) {
  const respond = useRespondInvitation(token)

  const {
    register,
    handleSubmit,
    control,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<InvitationFormValues>({
    // Alergias y mensaje: obligatorios según Ajustes (memoizado por combinación)
    resolver: zodResolver(getInvitationFormSchema(invitation.preguntas)),
    defaultValues: toInvitationFormValues(invitation),
  })

  const [pases, birthDate, companions] = useWatch({
    control,
    name: ['pases', 'fecha_nacimiento', 'acompanantes'],
  })
  const age = calculateAge(birthDate)
  const today = todayIso()

  const submit = (payload: InvitationResponseRequest) => {
    respond.mutate(payload, {
      // El toast lo muestra el MutationCache; aquí solo se marcan los campos que indica el backend.
      onError: (error) => {
        for (const [name, message] of mapBackendErrors(getErrorResponseData(error))) {
          setError(name, { message })
        }
      },
    })
  }

  const onConfirm = handleSubmit(
    (values) => submit(toConfirmRequest(values)),
    () => toast.error('Revisa los campos marcados antes de confirmar.'),
  )

  // "No podré asistir" no valida el formulario: solo envía el mensaje.
  const onDecline = () => {
    clearErrors()
    submit({ estado: 'rechazado', mensaje: getValues('mensaje').trim() })
  }

  const result = respond.data?.estado
  const feedback = result === 'confirmado' || result === 'rechazado' ? result : null

  return (
    <form noValidate className={styles.section} onSubmit={onConfirm}>
      <h3 className={styles.sectionTitle}>Confirma tu asistencia</h3>
      <p className={styles.sectionDesc}>
        Cuéntanos si podrás acompañarnos para reservar tus lugares.
      </p>

      {feedback && (
        <div
          role="status"
          className={cn(
            styles.feedback,
            feedback === 'confirmado' ? styles.feedbackSuccess : styles.feedbackInfo,
          )}
        >
          {SUCCESS_MESSAGES[feedback]}
        </div>
      )}

      {invitation.pases_totales > 1 && (
        <Controller
          control={control}
          name="pases"
          render={({ field }) => (
            <div className={styles.passesGroup} role="group" aria-labelledby="pases_label">
              <span id="pases_label" className={styles.passesLabel}>
                ¿Cuántos de tus {invitation.pases_totales} pases utilizarás?
              </span>
              <div className={styles.passesRow}>
                {Array.from({ length: invitation.pases_totales }, (_, i) => i + 1).map((n) => (
                  <Button
                    key={n}
                    type="button"
                    variant={field.value === n ? 'default' : 'outline'}
                    className={styles.passButton}
                    aria-pressed={field.value === n}
                    onClick={() => field.onChange(n)}
                  >
                    {n} {n === 1 ? 'Pase' : 'Pases'}
                  </Button>
                ))}
              </div>
            </div>
          )}
        />
      )}

      <FieldSet className={styles.fieldset}>
        <FieldLegend className={styles.legend}>Tus datos</FieldLegend>
        <div className={styles.formGrid}>
          <Field data-invalid={!!errors.fecha_nacimiento}>
            <FieldLabel htmlFor="fecha_nacimiento" className={styles.label}>
              Fecha de nacimiento *
            </FieldLabel>
            <Input
              id="fecha_nacimiento"
              type="date"
              max={today}
              className={styles.input}
              aria-invalid={!!errors.fecha_nacimiento}
              {...register('fecha_nacimiento')}
            />
            <FieldError errors={[errors.fecha_nacimiento]} />
          </Field>

          <Field>
            <FieldLabel htmlFor="edad" className={styles.label}>
              Edad
            </FieldLabel>
            <Input
              id="edad"
              readOnly
              tabIndex={-1}
              placeholder="Se calcula sola"
              className={styles.readonly}
              value={age === null ? '' : `${age} años`}
            />
          </Field>

          {invitation.preguntas.alergias.active && (
            <Field data-invalid={!!errors.restricciones_alimentarias} className={styles.wide}>
              <FieldLabel htmlFor="restricciones" className={styles.label}>
                Alergias, restricciones alimentarias o necesidades especiales
                {invitation.preguntas.alergias.required ? ' *' : ''}
              </FieldLabel>
              <Input
                id="restricciones"
                maxLength={255}
                placeholder={
                  invitation.preguntas.alergias.required
                    ? 'Ej. vegetariano, alergia al maní (o "Ninguna")'
                    : 'Ej. vegetariano, alergia al maní, silla de ruedas (opcional)'
                }
                className={styles.input}
                aria-invalid={!!errors.restricciones_alimentarias}
                {...register('restricciones_alimentarias')}
              />
              <FieldError errors={[errors.restricciones_alimentarias]} />
            </Field>
          )}
        </div>
      </FieldSet>

      {pases > 1 && (
        <FieldSet className={styles.fieldset}>
          <FieldLegend className={styles.legend}>Tus acompañantes</FieldLegend>
          <p className={styles.formHint}>
            Opcional, pero nos ayuda a agilizar el ingreso el día del evento.
          </p>
          {Array.from({ length: pases - 1 }, (_, i) => {
            const companionErrors = errors.acompanantes?.[i]
            const companionAge = calculateAge(companions[i]?.fecha_nacimiento ?? '')
            return (
              <div key={i} className={styles.companion}>
                <span className={styles.companionTitle}>
                  Acompañante {i + 1} · Pase {i + 2}
                </span>
                <div className={styles.formGrid}>
                  <Field className={styles.wide}>
                    <FieldLabel htmlFor={`acomp_${i}_nombre`} className={styles.label}>
                      Nombre completo
                    </FieldLabel>
                    <Input
                      id={`acomp_${i}_nombre`}
                      maxLength={150}
                      className={styles.input}
                      {...register(`acompanantes.${i}.nombre_completo`)}
                    />
                  </Field>
                  {invitation.solicitar_dni && (
                    <Field data-invalid={!!companionErrors?.dni}>
                      <FieldLabel htmlFor={`acomp_${i}_dni`} className={styles.label}>
                        DNI
                      </FieldLabel>
                      <Input
                        id={`acomp_${i}_dni`}
                        inputMode="numeric"
                        maxLength={8}
                        className={styles.input}
                        aria-invalid={!!companionErrors?.dni}
                        onInput={keepDigits}
                        {...register(`acompanantes.${i}.dni`)}
                      />
                      <FieldError errors={[companionErrors?.dni]} />
                    </Field>
                  )}
                  <Field data-invalid={!!companionErrors?.fecha_nacimiento}>
                    <FieldLabel htmlFor={`acomp_${i}_fecha`} className={styles.label}>
                      Fecha de nacimiento{companionAge !== null ? ` · ${companionAge} años` : ''}
                    </FieldLabel>
                    <Input
                      id={`acomp_${i}_fecha`}
                      type="date"
                      max={today}
                      className={styles.input}
                      aria-invalid={!!companionErrors?.fecha_nacimiento}
                      {...register(`acompanantes.${i}.fecha_nacimiento`)}
                    />
                    <FieldError errors={[companionErrors?.fecha_nacimiento]} />
                  </Field>
                </div>
              </div>
            )
          })}
        </FieldSet>
      )}

      {invitation.preguntas.mensaje.active && (
        <Field data-invalid={!!errors.mensaje} className={styles.messageField}>
          <FieldLabel htmlFor="dedicatoria" className={styles.label}>
            {invitation.preguntas.mensaje.required
              ? 'Mensaje o buenos deseos para la quinceañera *'
              : 'Mensaje o buenos deseos para la quinceañera (Opcional):'}
          </FieldLabel>
          <Textarea
            id="dedicatoria"
            rows={3}
            placeholder="¡Muchas felicidades en tus 15 años!..."
            className={styles.textarea}
            aria-invalid={!!errors.mensaje}
            {...register('mensaje')}
          />
          <FieldError errors={[errors.mensaje]} />
        </Field>
      )}

      <Controller
        control={control}
        name="consentimiento"
        render={({ field, fieldState }) => (
          <>
            <Field
              orientation="horizontal"
              data-invalid={fieldState.invalid}
              className={styles.consent}
            >
              <Checkbox
                id="consentimiento"
                checked={field.value}
                onCheckedChange={field.onChange}
                aria-invalid={fieldState.invalid}
              />
              <FieldLabel htmlFor="consentimiento" className={styles.consentText}>
                Autorizo el uso de mis datos personales y los de mis acompañantes únicamente para la
                organización y el control de ingreso de este evento, conforme a la Ley N.º 29733 de
                Protección de Datos Personales. *
              </FieldLabel>
            </Field>
            <FieldError className={styles.consentError} errors={[fieldState.error]} />
          </>
        )}
      />

      <div className={styles.buttons}>
        <Button type="submit" disabled={respond.isPending} className={styles.confirmButton}>
          {respond.isPending ? 'Procesando…' : 'Confirmar asistencia'}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={respond.isPending}
          className={styles.declineButton}
          onClick={onDecline}
        >
          No podré asistir
        </Button>
      </div>
    </form>
  )
}
