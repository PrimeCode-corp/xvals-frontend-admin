import { zodResolver } from '@hookform/resolvers/zod'
import { Ban, CircleCheck, UserRoundPen, UserRoundX } from 'lucide-react'
import { type FormEvent, useRef } from 'react'
import { useForm } from 'react-hook-form'

import { useLinksUnavailableReason } from '@/modules/events'
import { useParticipantFields } from '@/modules/settings'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'
import { Spinner } from '@/shared/components/ui/spinner'

import { EDITABLE_STATUS_OPTIONS } from '../../../constants/participants.status'
import { useEditParticipant } from '../../../hooks/useEditParticipant'
import { useNoticeForm } from '../../../hooks/useNoticeForm'
import {
  type EditParticipantFormValues,
  getEditParticipantFormSchema,
  type Participant,
} from '../../../types/participants.schemas'
import { changedValues } from '../../../utils/changed-values'
import { canConfirm, needsEnrollment } from '../../../utils/enrollment'
import { showFormErrors } from '../../../utils/form-errors'
import { omitInactiveFields } from '../../../utils/inactive-fields'
import { isInvitationClosed } from '../../../utils/invitation-link'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'
import { NoticeFields } from './NoticeFields'
import {
  ParticipantCommonFields,
  ParticipantExtraPassesField,
  ParticipantFormSection,
  ParticipantNotesField,
} from './ParticipantFormFields'

/** De un cancelado no se editan ni se envían el estado y los pases confirmados (van de relleno). */
function toFormValues(p: Participant): EditParticipantFormValues {
  return {
    nombres: p.nombres ?? '',
    ap_paterno: p.ap_paterno ?? '',
    ap_materno: p.ap_materno ?? '',
    telefono: p.telefono ?? '',
    correo: p.correo ?? '',
    dni: p.dni ?? '',
    pases_asignados: p.pases_asignados,
    estado: p.estado === 'cancelado' ? 'pendiente' : p.estado,
    pases_confirmados: p.estado === 'cancelado' ? 0 : (p.pases_confirmados ?? 0),
    edad: p.edad != null ? String(p.edad) : '',
    notas_internas: p.notas_internas ?? '',
  }
}

/** Los que se vacían al retirar los datos personales: ya no se editan. */
const PERSONAL_FIELDS = [
  'nombres',
  'ap_paterno',
  'ap_materno',
  'telefono',
  'correo',
  'dni',
  'notas_internas',
] as const satisfies readonly (keyof EditParticipantFormValues)[]

/** Deja solo dígitos mientras se escribe (edad). Se ejecuta antes del `onChange` de RHF. */
function keepAgeDigits(event: FormEvent<HTMLInputElement>) {
  const input = event.currentTarget
  input.value = input.value.replace(/\D/g, '').slice(0, 3)
}

interface IEditParticipantDialogProps {
  participant: Participant | null
  onClose: () => void
  /** Con `deliveries.send` se puede avisar al invitado. */
  canSend: boolean
}

/** Edición de datos y estado de confirmación. Se monta un formulario por participante. */
export function EditParticipantDialog({
  participant,
  onClose,
  canSend,
}: IEditParticipantDialogProps) {
  return (
    <Dialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialogWide}>
        {participant && (
          <EditParticipantForm
            key={participant.id}
            participant={participant}
            onDone={onClose}
            canSend={canSend}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IEditParticipantFormProps {
  participant: Participant
  onDone: () => void
  canSend: boolean
}

function EditParticipantForm({ participant, onDone, canSend }: IEditParticipantFormProps) {
  const update = useEditParticipant()
  /** `null` si se cerró el diálogo mientras se guardaba. */
  const formRef = useRef<HTMLFormElement>(null)
  const notice = useNoticeForm()
  const unavailableReason = useLinksUnavailableReason()
  const cancelled = participant.estado === 'cancelado'
  // Sin inscripción no se puede pasar a confirmado desde aquí (el backend lo rechaza)
  const confirmBlocked = participant.estado !== 'confirmado' && needsEnrollment(participant)
  const statusOptions = EDITABLE_STATUS_OPTIONS.filter(
    ({ value }) =>
      value !== 'confirmado' || participant.estado === 'confirmado' || canConfirm(participant),
  )
  // Solo a un confirmado con su inscripción (lo decide el backend, no el estado de la fila)
  const ageEditable = participant.puede_editar_edad === true
  const fields = useParticipantFields()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditParticipantFormValues>({
    // Schema según los campos activos de Ajustes; solo exige correo y celular, salvo a un
    // invitado antiguo que no los tenga y al que no se le toquen (memoizado)
    resolver: zodResolver(getEditParticipantFormSchema(fields, participant)),
    defaultValues: toFormValues(participant),
  })

  /** Los que ahora mismo muestran su error al lado (las notas no). */
  const fieldsWithError = (values: EditParticipantFormValues) => {
    const hidden = new Set<string>(['notas_internas'])
    if (participant.anonimizado) for (const field of PERSONAL_FIELDS) hidden.add(field)
    if (cancelled) hidden.add('estado').add('pases_confirmados')
    if (cancelled || !ageEditable) hidden.add('edad')
    const active = Object.keys(omitInactiveFields(values, fields)) as (keyof typeof values)[]
    return active.filter((field) => !hidden.has(field))
  }

  const onSubmit = async (values: EditParticipantFormValues) => {
    const { avisar } = notice.getValues()
    const { edad, ...data } = changedValues(toFormValues(participant), values)
    if (cancelled) {
      // Un cancelado solo cambia de estado al reactivar su invitación
      delete data.estado
      delete data.pases_confirmados
    }
    try {
      await update.mutateAsync({
        id: participant.id,
        payload: {
          ...omitInactiveFields(data, fields),
          // El backend la cambia en su respuesta vigente
          ...(ageEditable && edad !== undefined && { edad: Number(edad) }),
        },
        notify: avisar,
      })
      // Si se cerró mientras guardaba, puede haber otro invitado abierto
      if (formRef.current) onDone()
    } catch (error) {
      showFormErrors(error, formRef.current ? fieldsWithError(values) : [], setError)
    }
  }

  return (
    <>
      <DialogHeading
        icon={UserRoundPen}
        title={participant.anonimizado ? 'Editar estado y pases' : 'Editar participante'}
        description={participant.nombre_visible}
      />
      <form ref={formRef} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
        <FieldGroup className={styles.formGrid}>
          {participant.anonimizado ? (
            <>
              <div className={styles.span2}>
                <Callout tone="info" icon={UserRoundX}>
                  Sus datos personales se retiraron y ya no se pueden editar.
                </Callout>
              </div>
              <ParticipantExtraPassesField idPrefix="edit" register={register} errors={errors} />
            </>
          ) : (
            <ParticipantCommonFields
              idPrefix="edit"
              register={register}
              errors={errors}
              fields={fields}
              missing={[...participant.datos_faltantes, ...(participant.contacto_faltante ?? [])]}
            />
          )}

          <ParticipantFormSection>
            {cancelled ? (
              <div className={styles.span2}>
                <Callout tone="info" icon={Ban} title="Invitación cancelada">
                  Para cambiar su estado, usa "Reactivar invitación" en el menú del participante.
                </Callout>
              </div>
            ) : (
              <>
                <Field data-invalid={!!errors.estado}>
                  <FieldLabel htmlFor="edit_estado">Estado de confirmación</FieldLabel>
                  <NativeSelect
                    id="edit_estado"
                    aria-invalid={!!errors.estado}
                    {...register('estado')}
                  >
                    {statusOptions.map((option) => (
                      <NativeSelectOption
                        key={option.value}
                        value={option.value}
                        disabled={confirmBlocked && option.value === 'confirmado'}
                      >
                        {option.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                  {confirmBlocked && (
                    <FieldDescription>
                      Para confirmarlo, registra antes su inscripción (botón "Inscribir").
                    </FieldDescription>
                  )}
                  <FieldError errors={[errors.estado]} />
                </Field>

                <Field data-invalid={!!errors.pases_confirmados}>
                  <FieldLabel htmlFor="edit_pconf">Pases confirmados</FieldLabel>
                  <Input
                    id="edit_pconf"
                    type="number"
                    min={0}
                    max={participant.pases_totales}
                    aria-invalid={!!errors.pases_confirmados}
                    {...register('pases_confirmados', { valueAsNumber: true })}
                  />
                  <FieldDescription>Hasta titular + pases extra</FieldDescription>
                  <FieldError errors={[errors.pases_confirmados]} />
                </Field>

                {ageEditable && (
                  <Field data-invalid={!!errors.edad} className={styles.span2}>
                    <FieldLabel htmlFor="edit_edad">Edad</FieldLabel>
                    <Input
                      id="edit_edad"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={3}
                      aria-invalid={!!errors.edad}
                      onInput={keepAgeDigits}
                      {...register('edad')}
                    />
                    <FieldDescription>La que dio al confirmar</FieldDescription>
                    <FieldError errors={[errors.edad]} />
                  </Field>
                )}
              </>
            )}

            {!participant.anonimizado && (
              <ParticipantNotesField idPrefix="edit" register={register} />
            )}
          </ParticipantFormSection>

          {/* Sin enlace que abra (cancelado, anulado) o sin correo (datos retirados), no se le avisa */}
          {canSend && !isInvitationClosed(participant) && !participant.anonimizado && (
            <div className={styles.span2}>
              {unavailableReason ? (
                <p className={styles.noticeHint}>
                  {unavailableReason}: no se le puede avisar por correo del cambio.
                </p>
              ) : (
                <NoticeFields form={notice} />
              )}
            </div>
          )}
        </FieldGroup>
        <DialogFooter className={styles.dialogFooter}>
          <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? <Spinner /> : <CircleCheck />} Guardar cambios
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
