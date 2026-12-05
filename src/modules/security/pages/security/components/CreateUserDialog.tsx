import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Info, UserPlus } from 'lucide-react'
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
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'
import { Spinner } from '@/shared/components/ui/spinner'
import { ROLE_LABELS, ROLES } from '@/shared/permissions'

import { usePermissions } from '../../../hooks/usePermissions'
import { useResendInvitationAction } from '../../../hooks/useResendInvitationAction'
import { useCreateUser } from '../../../hooks/useUserMutations'
import { type CreateUserFormValues, createUserFormSchema } from '../../../types/security.schemas'
import { applyServerFieldErrors } from '../../../utils/server-errors'
import { securityCardStyles as styles } from '../security.styles'

const DEFAULT_VALUES: CreateUserFormValues = {
  username: '',
  nombres: '',
  apellidos: '',
  email: '',
  rol: ROLES.CLIENT,
}

const FIELDS = ['username', 'nombres', 'apellidos', 'email', 'rol'] as const

interface ICreateUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Alta de usuario: el backend le envía una invitación por correo para crear su contraseña. */
export function CreateUserDialog({ open, onOpenChange }: ICreateUserDialogProps) {
  // El administrador solo crea clientes: sin selector de rol.
  const canAssignRole = usePermissions().can('users.assign-role')
  const create = useCreateUser()
  const { resend } = useResendInvitationAction()
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const close = () => {
    reset(DEFAULT_VALUES)
    setGeneralError(null)
    create.reset()
    onOpenChange(false)
  }

  const onSubmit = (values: CreateUserFormValues) => {
    setGeneralError(null)
    const payload = canAssignRole ? values : { ...values, rol: ROLES.CLIENT }
    create.mutate(payload, {
      onSuccess: ({ invitacion, ...user }) => {
        if (invitacion.enviada) {
          toast.success(`Creamos el usuario ${user.username}.`, {
            description: `Le enviamos la invitación a ${invitacion.destino ?? user.email}.`,
          })
        } else {
          toast.warning('Usuario creado, pero no pudimos enviar la invitación', {
            description: 'Puedes reenviarla ahora o desde la lista de usuarios.',
            action: { label: 'Reenviar', onClick: () => resend(user) },
          })
        }
        close()
      },
      onError: (error) => {
        if (applyServerFieldErrors(error, setError, [...FIELDS])) return
        setGeneralError(getErrorMessage(error))
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>Nuevo usuario</DialogTitle>
            <DialogDescription>
              Le enviaremos un correo con un enlace para crear su contraseña. El enlace dura 72
              horas.
            </DialogDescription>
          </DialogHeader>

          {generalError && <Callout tone="danger" icon={CircleAlert} title={generalError} />}

          <FieldGroup>
            <Field data-invalid={!!errors.username}>
              <FieldLabel htmlFor="new-user-username">Usuario</FieldLabel>
              <Input
                id="new-user-username"
                autoComplete="off"
                autoFocus
                aria-invalid={!!errors.username}
                {...register('username')}
              />
              <FieldError errors={[errors.username]} />
            </Field>

            <div className={styles.row}>
              <Field data-invalid={!!errors.nombres}>
                <FieldLabel htmlFor="new-user-nombres">Nombres</FieldLabel>
                <Input
                  id="new-user-nombres"
                  aria-invalid={!!errors.nombres}
                  {...register('nombres')}
                />
                <FieldError errors={[errors.nombres]} />
              </Field>
              <Field data-invalid={!!errors.apellidos}>
                <FieldLabel htmlFor="new-user-apellidos">Apellidos</FieldLabel>
                <Input
                  id="new-user-apellidos"
                  aria-invalid={!!errors.apellidos}
                  {...register('apellidos')}
                />
                <FieldError errors={[errors.apellidos]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="new-user-email">Correo</FieldLabel>
              <Input
                id="new-user-email"
                type="email"
                autoComplete="off"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              <FieldError errors={[errors.email]} />
            </Field>

            {canAssignRole ? (
              <Field data-invalid={!!errors.rol}>
                <FieldLabel htmlFor="new-user-rol">Rol</FieldLabel>
                <NativeSelect id="new-user-rol" aria-invalid={!!errors.rol} {...register('rol')}>
                  {Object.values(ROLES).map((rol) => (
                    <NativeSelectOption key={rol} value={rol}>
                      {ROLE_LABELS[rol]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <FieldError errors={[errors.rol]} />
              </Field>
            ) : (
              <Callout tone="info" icon={Info}>
                Será un usuario Cliente: verá el resumen, los invitados y los envíos, sin poder
                cambiar nada.
              </Callout>
            )}
          </FieldGroup>

          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? <Spinner aria-hidden /> : <UserPlus />}
              Crear e invitar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
