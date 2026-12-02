import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Save } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'

import { useResendInvitationAction } from '../../../hooks/useResendInvitationAction'
import { useUpdateUser } from '../../../hooks/useUserMutations'
import {
  type EditUserFormValues,
  editUserFormSchema,
  type ManagedUser,
  type UpdateUserRequest,
} from '../../../types/security.schemas'
import { applyServerFieldErrors } from '../../../utils/server-errors'
import { securityCardStyles as styles } from '../security.styles'

interface IEditUserDialogProps {
  user: ManagedUser
  onClose: () => void
}

/** Nombres, apellidos y correo de otro usuario. Se monta uno por usuario (`key`). */
export function EditUserDialog({ user, onClose }: IEditUserDialogProps) {
  const update = useUpdateUser({ inForm: true })
  const { resend } = useResendInvitationAction()
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: { nombres: user.nombres, apellidos: user.apellidos, email: user.email },
  })

  const onSubmit = (values: EditUserFormValues) => {
    setGeneralError(null)
    // El correo solo se envía si cambió (el backend no distingue mayúsculas).
    const emailChanged = values.email.toLowerCase() !== user.email.toLowerCase()
    const changes: UpdateUserRequest = { nombres: values.nombres, apellidos: values.apellidos }
    if (emailChanged) changes.email = values.email

    update.mutate(
      { id: user.id, changes },
      {
        onSuccess: (saved) => {
          if (emailChanged && saved.estado === 'invitado') {
            // Cambiar el correo anula el enlace pendiente: se ofrece mandar uno nuevo.
            toast.success('Guardamos los cambios.', {
              description: 'La invitación anterior dejó de servir.',
              action: { label: 'Reenviar invitación', onClick: () => resend(saved) },
            })
          } else {
            toast.success('Guardamos los cambios.')
          }
          onClose()
        },
        onError: (error) => {
          if (applyServerFieldErrors(error, setError, ['nombres', 'apellidos', 'email'])) return
          setGeneralError(getErrorMessage(error))
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Editar a {user.name || user.username}</DialogTitle>
            <DialogDescription>Usuario {user.username}.</DialogDescription>
          </DialogHeader>

          {generalError && <Callout tone="danger" icon={CircleAlert} title={generalError} />}

          <FieldGroup>
            <div className={styles.row}>
              <Field data-invalid={!!errors.nombres}>
                <FieldLabel htmlFor="edit-user-nombres">Nombres</FieldLabel>
                <Input
                  id="edit-user-nombres"
                  aria-invalid={!!errors.nombres}
                  {...register('nombres')}
                />
                <FieldError errors={[errors.nombres]} />
              </Field>
              <Field data-invalid={!!errors.apellidos}>
                <FieldLabel htmlFor="edit-user-apellidos">Apellidos</FieldLabel>
                <Input
                  id="edit-user-apellidos"
                  aria-invalid={!!errors.apellidos}
                  {...register('apellidos')}
                />
                <FieldError errors={[errors.apellidos]} />
              </Field>
            </div>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="edit-user-email">Correo</FieldLabel>
              <Input
                id="edit-user-email"
                type="email"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              <FieldError errors={[errors.email]} />
            </Field>
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={!isDirty || update.isPending}>
              {update.isPending ? <Spinner aria-hidden /> : <Save />}
              Guardar cambios
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
