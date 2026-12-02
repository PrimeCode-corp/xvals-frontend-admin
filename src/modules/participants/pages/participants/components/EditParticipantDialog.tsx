import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck, UserRoundPen } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useParticipantFields } from '@/modules/settings'
import { getFieldErrors } from '@/shared/api-client'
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
import { useUpdateParticipant } from '../../../hooks/useUpdateParticipant'
import {
  type EditParticipantFormValues,
  getEditParticipantFormSchema,
  type Participant,
} from '../../../types/participants.schemas'
import { omitInactiveFields } from '../../../utils/inactive-fields'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'
import {
  ParticipantCommonFields,
  ParticipantFormSection,
  ParticipantNotesField,
} from './ParticipantFormFields'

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
    pases_confirmados: p.pases_confirmados ?? 0,
    notas_internas: p.notas_internas ?? '',
  }
}

interface IEditParticipantDialogProps {
  participant: Participant | null
  onClose: () => void
}

/** Edición de datos y estado de confirmación. Se monta un formulario por participante. */
export function EditParticipantDialog({ participant, onClose }: IEditParticipantDialogProps) {
  return (
    <Dialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialogWide}>
        {participant && (
          <EditParticipantForm key={participant.id} participant={participant} onDone={onClose} />
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IEditParticipantFormProps {
  participant: Participant
  onDone: () => void
}

function EditParticipantForm({ participant, onDone }: IEditParticipantFormProps) {
  const update = useUpdateParticipant()
  const fields = useParticipantFields()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EditParticipantFormValues>({
    // Schema según los campos activos de Ajustes; solo exige correo o celular (memoizado)
    resolver: zodResolver(getEditParticipantFormSchema(fields)),
    defaultValues: toFormValues(participant),
  })

  const onSubmit = (values: EditParticipantFormValues) => {
    update.mutate(
      { id: participant.id, payload: omitInactiveFields(values, fields) },
      {
        onSuccess: (updated) => {
          toast.success(`"${updated.nombre_visible}" actualizado`)
          onDone()
        },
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
            <Field data-invalid={!!errors.estado}>
              <FieldLabel htmlFor="edit_estado">Estado de confirmación</FieldLabel>
              <NativeSelect id="edit_estado" aria-invalid={!!errors.estado} {...register('estado')}>
                {EDITABLE_STATUS_OPTIONS.map((option) => (
                  <NativeSelectOption key={option.value} value={option.value}>
                    {option.label}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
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

            <ParticipantNotesField idPrefix="edit" register={register} />
          </ParticipantFormSection>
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
