import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { PasswordInput } from '@/shared/components/password-input'
import { RetryAfterNotice } from '@/shared/components/retry-after-notice'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'
import { formatDateTime } from '@/shared/utils/format-date'

import { useChangePassword } from '../../../hooks/useChangePassword'
import { useRetryLock } from '../../../hooks/useRetryLock'
import {
  type ChangePasswordFormValues,
  changePasswordFormSchema,
} from '../../../types/security.schemas'
import { applyServerFieldErrors } from '../../../utils/server-errors'
import { securityCardStyles as styles } from '../security.styles'

const DEFAULT_VALUES: ChangePasswordFormValues = {
  password_actual: '',
  password_nueva: '',
  confirmacion: '',
}

const SERVER_FIELDS = ['password_actual', 'password_nueva'] as const

/** "Cerramos 2 sesiones en otros dispositivos." */
function closedSessionsMessage(count: number): string {
  if (count === 0) return 'No había otras sesiones abiertas.'
  return count === 1
    ? 'Cerramos 1 sesión en otro dispositivo.'
    : `Cerramos ${count} sesiones en otros dispositivos.`
}

interface IPasswordCardProps {
  passwordChangedAt: string | null
}

/** Cambiar la contraseña. Cierra las demás sesiones; la actual sigue abierta. */
export function PasswordCard({ passwordChangedAt }: IPasswordCardProps) {
  const change = useChangePassword()
  const lock = useRetryLock()
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = ({ password_actual, password_nueva }: ChangePasswordFormValues) => {
    setGeneralError(null)
    change.mutate(
      { password_actual, password_nueva },
      {
        onSuccess: ({ mensaje, sesiones_cerradas }) => {
          reset(DEFAULT_VALUES)
          toast.success(mensaje, { description: closedSessionsMessage(sesiones_cerradas) })
        },
        onError: (error) => {
          if (lock.lockFrom(error)) return
          if (applyServerFieldErrors(error, setError, SERVER_FIELDS)) return
          setGeneralError(getErrorMessage(error))
        },
      },
    )
  }

  return (
    <Card>
      <CardHeader className={styles.header}>
        <CardTitle>
          <KeyRound />
          Contraseña
        </CardTitle>
        <CardDescription>
          {passwordChangedAt
            ? `La cambiaste por última vez el ${formatDateTime(passwordChangedAt)}.`
            : 'Aún no la has cambiado desde el panel.'}
        </CardDescription>
      </CardHeader>
      <CardContent className={styles.content}>
        {lock.isLocked && <RetryAfterNotice reason={lock.reason} remaining={lock.remaining} />}
        {generalError && !lock.isLocked && (
          <Callout tone="danger" icon={CircleAlert} title={generalError} />
        )}

        <form noValidate className={styles.form} onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <Field data-invalid={!!errors.password_actual}>
              <FieldLabel htmlFor="password-actual">Contraseña actual</FieldLabel>
              <PasswordInput
                id="password-actual"
                autoComplete="current-password"
                aria-invalid={!!errors.password_actual}
                {...register('password_actual')}
              />
              <FieldError errors={[errors.password_actual]} />
            </Field>
            <div className={styles.row}>
              <Field data-invalid={!!errors.password_nueva}>
                <FieldLabel htmlFor="password-nueva">Contraseña nueva</FieldLabel>
                <PasswordInput
                  id="password-nueva"
                  autoComplete="new-password"
                  aria-invalid={!!errors.password_nueva}
                  {...register('password_nueva')}
                />
                <FieldError errors={[errors.password_nueva]} />
              </Field>
              <Field data-invalid={!!errors.confirmacion}>
                <FieldLabel htmlFor="password-confirmacion">Repite la contraseña nueva</FieldLabel>
                <PasswordInput
                  id="password-confirmacion"
                  autoComplete="new-password"
                  aria-invalid={!!errors.confirmacion}
                  {...register('confirmacion')}
                />
                <FieldError errors={[errors.confirmacion]} />
              </Field>
            </div>
            <p className={styles.hint}>
              Al cambiarla se cierran tus sesiones en otros dispositivos. Esta sigue abierta.
            </p>
            <div className={styles.actions}>
              <Button type="submit" disabled={change.isPending || lock.isLocked}>
                {change.isPending && <Spinner aria-hidden />}
                Cambiar contraseña
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
