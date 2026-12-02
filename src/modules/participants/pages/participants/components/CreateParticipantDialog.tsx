import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { useGuestFormMode, useParticipantFields } from '@/modules/settings'
import { getFieldErrors } from '@/shared/api-client'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { FieldGroup } from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'

import { useCreateParticipant } from '../../../hooks/useCreateParticipant'
import {
  type CreateParticipantFormValues,
  getCreateParticipantFormSchema,
} from '../../../types/participants.schemas'
import { omitInactiveFields } from '../../../utils/inactive-fields'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'
import { ParticipantCommonFields, ParticipantNotesField } from './ParticipantFormFields'

const DEFAULT_VALUES: CreateParticipantFormValues = {
  nombres: '',
  ap_paterno: '',
  ap_materno: '',
  telefono: '',
  correo: '',
  dni: '',
  pases_asignados: 0,
  notas_internas: '',
}

const FIELDS = Object.keys(DEFAULT_VALUES) as (keyof CreateParticipantFormValues)[]

interface ICreateParticipantDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Registro de un invitado nuevo. */
export function CreateParticipantDialog({ open, onOpenChange }: ICreateParticipantDialogProps) {
  const create = useCreateParticipant()
  const fields = useParticipantFields()
  const guestFormMode = useGuestFormMode()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateParticipantFormValues>({
    // Schema según los campos activos/obligatorios de Ajustes (memoizado por configuración)
    resolver: zodResolver(getCreateParticipantFormSchema(fields, guestFormMode)),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = (values: CreateParticipantFormValues) => {
    create.mutate(omitInactiveFields(values, fields), {
      onSuccess: () => {
        reset(DEFAULT_VALUES)
        onOpenChange(false)
      },
      onError: (error) => {
        for (const [field, message] of Object.entries(getFieldErrors(error))) {
          const name = FIELDS.find((f) => f === field)
          if (name) setError(name, { message })
        }
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={styles.dialogWide}>
        <DialogHeading
          icon={UserPlus}
          title="Nuevo participante"
          description="Se generará un enlace único de confirmación, sin usuario ni contraseña."
        />
        <form noValidate onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup className={styles.formGrid}>
            <ParticipantCommonFields
              idPrefix="new"
              register={register}
              errors={errors}
              fields={fields}
              guestFormMode={guestFormMode}
            />
            <ParticipantNotesField idPrefix="new" register={register} />
          </FieldGroup>
          <DialogFooter className={styles.dialogFooter}>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? <Spinner /> : <UserPlus />} Registrar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
