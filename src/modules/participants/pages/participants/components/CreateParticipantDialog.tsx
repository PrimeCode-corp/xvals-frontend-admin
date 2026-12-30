import { zodResolver } from '@hookform/resolvers/zod'
import { UserPlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'

import { useParticipantFields } from '@/modules/settings'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { FieldGroup } from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'

import { useCreateParticipant } from '../../../hooks/useCreateParticipant'
import {
  type CreateParticipantFormValues,
  type CreateParticipantRequest,
  getCreateParticipantFormSchema,
  type PossibleDuplicate,
} from '../../../types/participants.schemas'
import { showFormErrors } from '../../../utils/form-errors'
import { omitInactiveFields } from '../../../utils/inactive-fields'
import { getPossibleDuplicates } from '../../../utils/possible-duplicates'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'
import {
  ParticipantCommonFields,
  ParticipantFormSection,
  ParticipantNotesField,
} from './ParticipantFormFields'
import { PossibleDuplicateDialog } from './PossibleDuplicateDialog'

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

/** Los que muestran su error al lado (las notas no). */
const FIELDS_WITH_ERROR = (
  Object.keys(DEFAULT_VALUES) as (keyof CreateParticipantFormValues)[]
).filter((field) => field !== 'notas_internas')

interface ICreateParticipantDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Registro de un invitado nuevo. */
export function CreateParticipantDialog({ open, onOpenChange }: ICreateParticipantDialogProps) {
  const create = useCreateParticipant()
  const fields = useParticipantFields()
  /** `null` si se cerró el diálogo mientras se guardaba. */
  const formRef = useRef<HTMLFormElement>(null)
  // Registro en pausa: ya hay un invitado idéntico y falta decidir si se crea igual
  const [duplicate, setDuplicate] = useState<{
    payload: CreateParticipantRequest
    matches: PossibleDuplicate[]
  } | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateParticipantFormValues>({
    // Schema según los campos activos de Ajustes; solo exige correo y celular (memoizado)
    resolver: zodResolver(getCreateParticipantFormSchema(fields)),
    defaultValues: DEFAULT_VALUES,
  })

  const save = (payload: CreateParticipantRequest, confirmDuplicate = false) => {
    create.mutate(
      { payload, confirmDuplicate },
      {
        onSuccess: () => {
          setDuplicate(null)
          reset(DEFAULT_VALUES)
          onOpenChange(false)
        },
        onError: (error) => {
          const matches = getPossibleDuplicates(error)
          setDuplicate(matches && { payload, matches })
          if (matches) return
          const visible = formRef.current ? FIELDS_WITH_ERROR.filter((f) => f in payload) : []
          showFormErrors(error, visible, setError)
        },
      },
    )
  }

  const onSubmit = (values: CreateParticipantFormValues) => save(omitInactiveFields(values, fields))

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={styles.dialogWide}>
          <DialogHeading
            icon={UserPlus}
            title="Nuevo participante"
            description="Se generará un enlace único de confirmación, sin usuario ni contraseña."
          />
          <form ref={formRef} noValidate onSubmit={(event) => void handleSubmit(onSubmit)(event)}>
            <FieldGroup className={styles.formGrid}>
              <ParticipantCommonFields
                idPrefix="new"
                register={register}
                errors={errors}
                fields={fields}
              />
              <ParticipantFormSection>
                <ParticipantNotesField idPrefix="new" register={register} />
              </ParticipantFormSection>
            </FieldGroup>
            <DialogFooter className={styles.dialogFooter}>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? <Spinner /> : <UserPlus />} Registrar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <PossibleDuplicateDialog
        matches={duplicate?.matches ?? null}
        isPending={create.isPending}
        onCancel={() => setDuplicate(null)}
        onConfirm={() => duplicate && save(duplicate.payload, true)}
      />
    </>
  )
}
