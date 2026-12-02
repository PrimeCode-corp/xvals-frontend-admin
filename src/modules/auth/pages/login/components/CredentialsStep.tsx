import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'

import { getErrorMessage, getRetryAfter, parseApiError } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { PasswordInput } from '@/shared/components/password-input'
import { RetryAfterNotice } from '@/shared/components/retry-after-notice'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import { useCountdown } from '@/shared/hooks/use-countdown'

import { authFormStyles as formStyles } from '../../../components/AuthShell.styles'
import { AUTH_ROUTES } from '../../../constants/auth.routes'
import { useLogin } from '../../../hooks/useLogin'
import {
  type LoginFormValues,
  loginFormSchema,
  type TwoFactorChallenge,
} from '../../../types/auth.schemas'
import { loginStyles as styles } from '../login.styles'

/** A partir de cuántos intentos restantes se avisa al usuario. */
const FEW_ATTEMPTS = 3

export interface ILockout {
  reason: string | undefined
  seconds: number
}

interface ICredentialsStepProps {
  defaultUsername?: string
  /** Bloqueo que llega del paso 2FA (código incorrecto que bloqueó la cuenta). */
  initialLockout?: ILockout | null
  /** Avisos sobre el formulario (sesión expirada, contraseña restablecida…). */
  notices?: ReactNode
  onChallenge: (challenge: TwoFactorChallenge, username: string) => void
  onSuccess: () => void
}

function attemptsMessage(remaining: number) {
  return remaining === 1
    ? 'Te queda 1 intento antes de que la cuenta se bloquee temporalmente.'
    : `Te quedan ${remaining} intentos antes de que la cuenta se bloquee temporalmente.`
}

/** Primer paso del login: usuario y contraseña. */
export function CredentialsStep({
  defaultUsername = '',
  initialLockout = null,
  notices,
  onChallenge,
  onSuccess,
}: ICredentialsStepProps) {
  const { mutate, isPending, error } = useLogin()
  const lockout = useCountdown(initialLockout?.seconds)
  const [lockReason, setLockReason] = useState(initialLockout?.reason)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { username: defaultUsername, password: '' },
  })

  const onSubmit = (values: LoginFormValues) => {
    mutate(values, {
      onSuccess: (response) => {
        if (response.requiere_2fa) onChallenge(response, values.username)
        else onSuccess()
      },
      onError: (err) => {
        const seconds = getRetryAfter(err)
        if (seconds) {
          setLockReason(parseApiError(err)?.motivo)
          lockout.start(seconds)
        }
      },
    })
  }

  // Los 429 se muestran como aviso de espera; el resto, como error del formulario.
  const showError = !!error && !getRetryAfter(error)
  const remainingAttempts = parseApiError(error)?.intentos_restantes

  return (
    <>
      {(notices || showError || lockout.isRunning) && (
        <div className={styles.notices}>
          {notices}
          {lockout.isRunning && (
            <RetryAfterNotice reason={lockReason} remaining={lockout.remaining} />
          )}
          {showError && (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(error)}>
              {remainingAttempts !== undefined && remainingAttempts <= FEW_ATTEMPTS
                ? attemptsMessage(remainingAttempts)
                : undefined}
            </Callout>
          )}
        </div>
      )}

      <form noValidate className={styles.form} onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <Field data-invalid={!!errors.username}>
            <FieldLabel htmlFor="username">Usuario</FieldLabel>
            <Input
              id="username"
              autoComplete="username"
              autoFocus={!defaultUsername}
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!errors.username}
              {...register('username')}
            />
            <FieldError errors={[errors.username]} />
          </Field>

          <Field data-invalid={!!errors.password}>
            <div className={formStyles.labelRow}>
              <FieldLabel htmlFor="password">Contraseña</FieldLabel>
              <Link to={AUTH_ROUTES.FORGOT_PASSWORD} className={formStyles.link}>
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              autoFocus={!!defaultUsername}
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            <FieldError errors={[errors.password]} />
          </Field>

          <Button
            type="submit"
            size="lg"
            className={formStyles.submit}
            disabled={isPending || lockout.isRunning}
          >
            {isPending ? (
              <>
                <Spinner aria-hidden />
                Ingresando…
              </>
            ) : (
              'Ingresar'
            )}
          </Button>
        </FieldGroup>
      </form>
    </>
  )
}
