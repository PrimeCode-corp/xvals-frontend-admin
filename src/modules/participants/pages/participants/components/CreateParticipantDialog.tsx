import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { useForm } from 'react-hook-form'

import { useRequireDni } from '@/modules/settings'
import { getFieldErrors } from '@/shared/api-client'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { FieldGroup } from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'

import { useCreateParticipant } from '../../../hooks/useCreateParticipant'
import {
  type CreateParticipantFormValues,
  createParticipantFormSchema,
  createParticipantFormSchemaWithoutDni,
} from '../../../types/participants.schemas'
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
  const requireDni = useRequireDni()

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateParticipantFormValues>({
    resolver: zodResolver(
      requireDni ? createParticipantFormSchema : createParticipantFormSchemaWithoutDni,
    ),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = (values: CreateParticipantFormValues) => {
    create.mutate(values, {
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
              requireDni={requireDni}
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
