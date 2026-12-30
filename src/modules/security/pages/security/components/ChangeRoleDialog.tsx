import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'
import { Spinner } from '@/shared/components/ui/spinner'
import { ROLE_LABELS, type Role } from '@/shared/permissions'

import { useAccount } from '../../../hooks/useAccount'
import { useUpdateUser } from '../../../hooks/useUserMutations'
import {
  type ChangeRoleFormValues,
  changeRoleFormSchema,
  type ManagedUser,
} from '../../../types/security.schemas'
import { securityCardStyles as styles } from '../security.styles'

interface IChangeRoleDialogProps {
  /** Con un rol que el panel no conoce no se ofrece el cambio. */
  user: ManagedUser & { rol: Role }
  onClose: () => void
}

/** Cambia el rol (solo superadmin). Es la confirmación: avisa que se cierran sus sesiones. */
export function ChangeRoleDialog({ user, onClose }: IChangeRoleDialogProps) {
  const update = useUpdateUser({ inForm: true })
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangeRoleFormValues>({
    resolver: zodResolver(changeRoleFormSchema),
    defaultValues: { rol: user.rol },
  })
  const roles = useAccount().data?.roles_asignables ?? []
  // El rol actual siempre aparece, aunque ya no se pueda asignar (`cliente`).
  const options = roles.includes(user.rol) ? roles : [user.rol, ...roles]
  const rol = useWatch({ control, name: 'rol' })

  const onSubmit = (values: ChangeRoleFormValues) => {
    setGeneralError(null)
    update.mutate(
      { id: user.id, changes: { rol: values.rol } },
      {
        onSuccess: (saved) => {
          toast.success(`${saved.name || saved.username} ahora es ${ROLE_LABELS[saved.rol]}.`)
          onClose()
        },
        // 409 `ultimo_superadmin`, 403…: el motivo del backend, dentro del diálogo.
        onError: (error) => setGeneralError(getErrorMessage(error)),
      },
    )
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <AlertDialogHeader>
            <AlertDialogTitle>Cambiar el rol de {user.name || user.username}</AlertDialogTitle>
            <AlertDialogDescription>
              El cambio es inmediato: se cerrarán sus sesiones abiertas y tendrá que volver a
              iniciar sesión.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {generalError && <Callout tone="danger" icon={CircleAlert} title={generalError} />}

          <Field data-invalid={!!errors.rol}>
            <FieldLabel htmlFor="change-role-rol">Rol</FieldLabel>
            <NativeSelect id="change-role-rol" aria-invalid={!!errors.rol} {...register('rol')}>
              {options.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {ROLE_LABELS[value]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldError errors={[errors.rol]} />
          </Field>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button type="submit" disabled={rol === user.rol || update.isPending}>
              {update.isPending && <Spinner aria-hidden />}
              Cambiar rol
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
