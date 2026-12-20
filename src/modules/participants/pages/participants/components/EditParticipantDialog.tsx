import { zodResolver } from '@hookform/resolvers/zod'
import { Ban, CircleCheck, UserRoundPen } from 'lucide-react'
import type { FormEvent } from 'react'
import { useForm } from 'react-hook-form'

import { useParticipantFields } from '@/modules/settings'
import { getFieldErrors } from '@/shared/api-client'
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
import { needsEnrollment } from '../../../utils/enrollment'
import { omitInactiveFields } from '../../../utils/inactive-fields'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'
import { NoticeFields } from './NoticeFields'
import {
  ParticipantCommonFields,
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
  const notice = useNoticeForm()
  const cancelled = participant.estado === 'cancelado'
  // Sin inscripción no se puede pasar a confirmado desde aquí (el backend lo rechaza)
  const confirmBlocked = participant.estado !== 'confirmado' && needsEnrollment(participant)
  // Solo a un confirmado con su inscripción (lo decide el backend, no el estado de la fila)
  const ageEditable = participant.puede_editar_edad === true
  const fields = useParticipantFields()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditParticipantFormValues>({
    // Schema según los campos activos de Ajustes; solo exige correo o celular (memoizado)
    resolver: zodResolver(getEditParticipantFormSchema(fields, ageEditable)),
    defaultValues: toFormValues(participant),
  })

  const onSubmit = (values: EditParticipantFormValues) => {
    const { estado, pases_confirmados, edad, ...data } = values
    const { avisar, canal } = notice.getValues()
    // La edad solo viaja si se corrigió: el backend la cambia en su respuesta vigente
    const age = ageEditable && Number(edad) !== participant.edad ? { edad: Number(edad) } : {}
    update.mutate(
      {
        id: participant.id,
        // Un cancelado solo cambia de estado al reactivar su invitación
        payload: omitInactiveFields(
          cancelled ? data : { ...data, estado, pases_confirmados, ...age },
          fields,
        ),
        noticeChannel: avisar ? canal : undefined,
      },
      {
        onSuccess: onDone,
        onError: (error) => {
          for (const [field, message] of Object.entries(getFieldErrors(error))) {
            if (field in values) setError(field as keyof EditParticipantFormValues, { message })
          }
        },
      },
    )
  }

  return (
    <>
      <DialogHeading
        icon={UserRoundPen}
        title="Editar participante"
        description={participant.nombre_visible}
      />
      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup className={styles.formGrid}>
          <ParticipantCommonFields
            idPrefix="edit"
            register={register}
            errors={errors}
            fields={fields}
            missing={participant.datos_faltantes}
          />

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
                    {EDITABLE_STATUS_OPTIONS.map((option) => (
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

            <ParticipantNotesField idPrefix="edit" register={register} />
          </ParticipantFormSection>

          {/* El enlace de un cancelado no abre: no se le avisa */}
          {canSend && !cancelled && (
            <div className={styles.span2}>
              <NoticeFields idPrefix="edit_notice" form={notice} />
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
