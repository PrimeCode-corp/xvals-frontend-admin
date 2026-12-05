import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage, parseApiError } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { PasswordInput } from '@/shared/components/password-input'
import { RetryAfterNotice } from '@/shared/components/retry-after-notice'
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
import { Spinner } from '@/shared/components/ui/spinner'

import { SECURITY_ERROR_REASONS } from '../../../constants/security.constants'
import { securityKeys } from '../../../constants/security.keys'
import { useDisableTwoFactor } from '../../../hooks/useDisableTwoFactor'
import { useRetryLock } from '../../../hooks/useRetryLock'
import {
  type CurrentPasswordFormValues,
  currentPasswordFormSchema,
} from '../../../types/security.schemas'
import { applyServerFieldErrors } from '../../../utils/server-errors'
import { securityCardStyles as styles } from '../security.styles'

const DEFAULT_VALUES: CurrentPasswordFormValues = { password_actual: '' }

interface IDisableTwoFactorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Confirma con la contraseña actual antes de desactivar la verificación en dos pasos. */
export function DisableTwoFactorDialog({ open, onOpenChange }: IDisableTwoFactorDialogProps) {
  const queryClient = useQueryClient()
  const disable = useDisableTwoFactor()
  const lock = useRetryLock()
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CurrentPasswordFormValues>({
    resolver: zodResolver(currentPasswordFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const close = () => {
    reset(DEFAULT_VALUES)
    setGeneralError(null)
    onOpenChange(false)
  }

  const onSubmit = ({ password_actual }: CurrentPasswordFormValues) => {
    setGeneralError(null)
    disable.mutate(password_actual, {
      onSuccess: () => {
        toast.success('Desactivaste la verificación en dos pasos.')
        close()
      },
      onError: (error) => {
        if (lock.lockFrom(error)) return
        if (applyServerFieldErrors(error, setError, ['password_actual'])) return
        if (parseApiError(error)?.motivo === SECURITY_ERROR_REASONS.REQUIRED) {
          // La organización la volvió obligatoria: se refresca el estado de la tarjeta.
          void queryClient.invalidateQueries({ queryKey: securityKeys.account() })
        }
        setGeneralError(getErrorMessage(error))
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <AlertDialogContent>
        <form noValidate className={styles.dialogForm} onSubmit={handleSubmit(onSubmit)}>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Desactivar la verificación en dos pasos?</AlertDialogTitle>
            <AlertDialogDescription>
              Al iniciar sesión ya no te pediremos el código del correo. Confirma con tu contraseña.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {lock.isLocked && <RetryAfterNotice reason={lock.reason} remaining={lock.remaining} />}
          {generalError && !lock.isLocked && (
            <Callout tone="danger" icon={CircleAlert} title={generalError} />
          )}

          <Field data-invalid={!!errors.password_actual}>
            <FieldLabel htmlFor="disable-2fa-password">Contraseña actual</FieldLabel>
            <PasswordInput
              id="disable-2fa-password"
              autoComplete="current-password"
              autoFocus
              aria-invalid={!!errors.password_actual}
              {...register('password_actual')}
            />
            <FieldError errors={[errors.password_actual]} />
          </Field>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={disable.isPending || lock.isLocked}
            >
              {disable.isPending && <Spinner aria-hidden />}
              Desactivar
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
