import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck, ClipboardPen, Info } from 'lucide-react'
import type { FormEvent } from 'react'
import { Controller, useForm } from 'react-hook-form'

import { getErrorMessage, getErrorStatus, getNestedFieldErrors } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import { Textarea } from '@/shared/components/ui/textarea'

import { useEnrollment } from '../../../hooks/useEnrollment'
import { useEnrollParticipant } from '../../../hooks/useEnrollParticipant'
import { useNoticeForm } from '../../../hooks/useNoticeForm'
import {
  type EnrollmentFormValues,
  type EnrollmentInfo,
  getEnrollmentFormSchema,
  MAX_ALLERGIES_LENGTH,
  MAX_MESSAGE_LENGTH,
  type Participant,
} from '../../../types/participants.schemas'
import { toEnrollmentRules, toEnrollRequest } from '../../../utils/enrollment'
import { isInvitationClosed } from '../../../utils/invitation-link'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'
import { NoticeFields } from './NoticeFields'

export interface IEnrollTarget {
  participant: Participant
  /** Se abrió desde "Marcar como confirmado": explica por qué hay que inscribirlo antes. */
  toConfirm?: boolean
}

interface IEnrollParticipantDialogProps {
  target: IEnrollTarget | null
  onClose: () => void
  /** Con `deliveries.send` se le puede enviar la confirmación de asistencia. */
  canSend: boolean
}

type Enroll = ReturnType<typeof useEnrollParticipant>

/**
 * Inscripción de un invitado desde el panel, para quien no puede recibir el código en su celular:
 * el anfitrión llena lo que el invitado llenaría al confirmar en el formulario público.
 */
export function EnrollParticipantDialog({
  target,
  onClose,
  canSend,
}: IEnrollParticipantDialogProps) {
  const enroll = useEnrollParticipant()

  return (
    <Dialog
      open={target !== null}
      // Con aviso puede tardar: mientras tanto no se cierra
      onOpenChange={(open) => !open && !enroll.isPending && onClose()}
    >
      <DialogContent className={styles.dialogWide}>
        {target && (
          <>
            <DialogHeading
              icon={ClipboardPen}
              title="Inscribir participante"
              description={target.participant.nombre_visible}
            />
            <EnrollContent
              key={target.participant.id}
              target={target}
              enroll={enroll}
              onDone={onClose}
              canSend={canSend}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IEnrollContentProps {
  target: IEnrollTarget
  enroll: Enroll
  onDone: () => void
  canSend: boolean
}

/** Carga qué pide el formulario de este invitado antes de montarlo. */
function EnrollContent(props: IEnrollContentProps) {
  const enrollment = useEnrollment(props.target.participant.id)

  if (enrollment.isPending) {
    return (
      <p className={styles.enrollStatus}>
        <Spinner /> Cargando el formulario…
      </p>
    )
  }
  if (enrollment.isError) {
    return <p className={styles.enrollStatus}>{getErrorMessage(enrollment.error)}</p>
  }
  // La lista en pantalla estaba desactualizada
  if (enrollment.data.puede_inscribir === false) {
    return (
      <Callout tone="warning" title="Ya no se puede inscribir">
        Este invitado ya tiene su inscripción registrada o su invitación está cancelada. Actualiza
        la lista para ver su estado.
      </Callout>
    )
  }
  return <EnrollForm {...props} info={enrollment.data} />
}

/** Deja solo dígitos mientras se escribe. Se ejecuta antes del `onChange` de RHF. */
const keepDigits = (max: number) => (event: FormEvent<HTMLInputElement>) => {
  const input = event.currentTarget
  input.value = input.value.replace(/\D/g, '').slice(0, max)
}
const keepDniDigits = keepDigits(8)
const keepAgeDigits = keepDigits(3)

function EnrollForm({
  target: { participant, toConfirm },
  enroll,
  onDone,
  canSend,
  info,
}: IEnrollContentProps & { info: EnrollmentInfo }) {
  const notice = useNoticeForm()
  const rules = toEnrollmentRules(info)

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EnrollmentFormValues>({
    // Schema según las reglas que devolvió el backend (memoizado)
    resolver: zodResolver(getEnrollmentFormSchema(rules)),
    defaultValues: {
      nombres: '',
      ap_paterno: '',
      // Se puede corregir; si se vacía, no se envía y el backend conserva el guardado
      ap_materno: info.invitado.ap_materno ?? '',
      dni: '',
      edad: '',
      alergias: '',
      mensaje: '',
      consentimiento: false,
    },
  })

  const onSubmit = (values: EnrollmentFormValues) => {
    const { avisar } = notice.getValues()
    enroll.mutate(
      { participant, payload: toEnrollRequest(values, rules, avisar) },
      {
        onSuccess: onDone,
        onError: (error) => {
          // 409 (ya inscrito, cancelado): no hay nada que corregir aquí; el toast da el motivo
          if (getErrorStatus(error) === 409) return onDone()
          for (const [field, message] of Object.entries(getNestedFieldErrors(error))) {
            if (field in values) setError(field as keyof EnrollmentFormValues, { message })
          }
        },
      },
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup className={styles.formGrid}>
        <div className={styles.span2}>
          {toConfirm ? (
            <Callout tone="info" icon={Info} title="Falta su inscripción">
              Para marcarlo como confirmado, registra antes su inscripción: son los datos que el
              invitado llenaría al confirmar desde su invitación.
            </Callout>
          ) : (
            <FieldDescription>
              Llena lo que el invitado llenaría al confirmar desde su invitación. Al guardar queda
              confirmado.
            </FieldDescription>
          )}
        </div>

        {/* Nombres y apellido paterno: si ya los tiene, se muestran sin editar */}
        <Field data-invalid={!!errors.nombres}>
          <FieldLabel htmlFor="enroll_nombres">Nombres</FieldLabel>
          {rules.nombres === 'off' ? (
            <Input id="enroll_nombres" value={info.invitado.nombres ?? ''} readOnly disabled />
          ) : (
            <Input id="enroll_nombres" aria-invalid={!!errors.nombres} {...register('nombres')} />
          )}
          <FieldError errors={[errors.nombres]} />
        </Field>

        <Field data-invalid={!!errors.ap_paterno}>
          <FieldLabel htmlFor="enroll_paterno">Apellido paterno</FieldLabel>
          {rules.ap_paterno === 'off' ? (
            <Input id="enroll_paterno" value={info.invitado.ap_paterno ?? ''} readOnly disabled />
          ) : (
            <Input
              id="enroll_paterno"
              aria-invalid={!!errors.ap_paterno}
              {...register('ap_paterno')}
            />
          )}
          <FieldError errors={[errors.ap_paterno]} />
        </Field>

        {rules.ap_materno !== 'off' && (
          <Field data-invalid={!!errors.ap_materno}>
            <FieldLabel htmlFor="enroll_materno">Apellido materno</FieldLabel>
            <Input
              id="enroll_materno"
              aria-invalid={!!errors.ap_materno}
              {...register('ap_materno')}
            />
            {rules.ap_materno === 'optional' && <FieldDescription>Opcional</FieldDescription>}
            <FieldError errors={[errors.ap_materno]} />
          </Field>
        )}

        {rules.dni !== 'off' && (
          <Field data-invalid={!!errors.dni}>
            <FieldLabel htmlFor="enroll_dni">DNI</FieldLabel>
            <Input
              id="enroll_dni"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              placeholder="12345678"
              aria-invalid={!!errors.dni}
              onInput={keepDniDigits}
              {...register('dni')}
            />
            {rules.dni === 'optional' && <FieldDescription>Opcional</FieldDescription>}
            <FieldError errors={[errors.dni]} />
          </Field>
        )}

        <Field data-invalid={!!errors.edad}>
          <FieldLabel htmlFor="enroll_edad">Edad</FieldLabel>
          <Input
            id="enroll_edad"
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            placeholder="Ej. 32"
            aria-invalid={!!errors.edad}
            onInput={keepAgeDigits}
            {...register('edad')}
          />
          <FieldDescription>Años cumplidos (desde {rules.minAge})</FieldDescription>
          <FieldError errors={[errors.edad]} />
        </Field>

        {rules.alergias !== 'off' && (
          <Field data-invalid={!!errors.alergias} className={styles.span2}>
            <FieldLabel htmlFor="enroll_alergias">Alergias o restricciones alimentarias</FieldLabel>
            <Input
              id="enroll_alergias"
              maxLength={MAX_ALLERGIES_LENGTH}
              placeholder='Ej. Maní. Si no tiene, "Ninguna"'
              aria-invalid={!!errors.alergias}
              {...register('alergias')}
            />
            {rules.alergias === 'optional' && <FieldDescription>Opcional</FieldDescription>}
            <FieldError errors={[errors.alergias]} />
          </Field>
        )}

        {rules.mensaje !== 'off' && (
          <Field data-invalid={!!errors.mensaje} className={styles.span2}>
            <FieldLabel htmlFor="enroll_mensaje">Palabras para la quinceañera</FieldLabel>
            <Textarea
              id="enroll_mensaje"
              maxLength={MAX_MESSAGE_LENGTH}
              aria-invalid={!!errors.mensaje}
              {...register('mensaje')}
            />
            {rules.mensaje === 'optional' && <FieldDescription>Opcional</FieldDescription>}
            <FieldError errors={[errors.mensaje]} />
          </Field>
        )}

        <Field data-invalid={!!errors.consentimiento} className={styles.span2}>
          <Controller
            control={control}
            name="consentimiento"
            render={({ field }) => (
              <label className={styles.consent}>
                <Checkbox
                  className={styles.consentBox}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  aria-invalid={!!errors.consentimiento}
                />
                Declaro que el invitado me autorizó a registrar sus datos y que acepta su
                tratamiento para gestionar su asistencia al evento.
              </label>
            )}
          />
          <FieldError errors={[errors.consentimiento]} />
        </Field>

        {/* A un anulado el backend no le avisa: su enlace no abre */}
        {canSend && !isInvitationClosed(participant) && (
          <div className={styles.span2}>
            <NoticeFields form={notice} hint="Le envía la confirmación de su asistencia." />
          </div>
        )}
      </FieldGroup>
      <DialogFooter className={styles.dialogFooter}>
        <DialogClose
          render={<Button type="button" variant="outline" />}
          disabled={enroll.isPending}
        >
          Cancelar
        </DialogClose>
        <Button type="submit" disabled={enroll.isPending}>
          {enroll.isPending ? <Spinner /> : <CircleCheck />} Registrar inscripción
        </Button>
      </DialogFooter>
    </form>
  )
}
