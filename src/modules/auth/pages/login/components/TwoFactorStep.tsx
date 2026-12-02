import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, CircleAlert } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage, getRetryAfter, parseApiError } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { OtpCodeInput } from '@/shared/components/otp-code-input'
import { RetryAfterNotice } from '@/shared/components/retry-after-notice'
import { Button } from '@/shared/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'
import { useCountdown } from '@/shared/hooks/use-countdown'
import { formatCountdown } from '@/shared/utils/format-countdown'

import { authFormStyles as formStyles } from '../../../components/AuthShell.styles'
import { useResendTwoFactor } from '../../../hooks/useResendTwoFactor'
import { useVerifyTwoFactor } from '../../../hooks/useVerifyTwoFactor'
import {
  type TwoFactorChallenge,
  type TwoFactorFormValues,
  twoFactorFormSchema,
} from '../../../types/auth.schemas'
import { AUTH_ERROR_REASONS } from '../../../utils/auth-errors'
import { loginStyles as styles } from '../login.styles'

const DEFAULT_VALUES: TwoFactorFormValues = { code: '' }

interface ITwoFactorStepProps {
  challenge: TwoFactorChallenge
  onBack: () => void
  /**
   * El desafío ya no sirve (venció, se agotaron los intentos o falló el envío del código): hay
   * que volver a ingresar usuario y contraseña. Recibe el mensaje del backend.
   */
  onExpired: (message: string) => void
  /** La cuenta quedó bloqueada (429 `cuenta_bloqueada`): el desafío se anula. */
  onLocked: (seconds: number) => void
  onSuccess: () => void
}

function wrongCodeMessage(message: string, remaining: number | undefined) {
  if (remaining === undefined) return message
  return remaining === 1
    ? `${message} Te queda 1 intento.`
    : `${message} Te quedan ${remaining} intentos.`
}

/** Segundo paso del login: código de 6 dígitos enviado por correo. */
export function TwoFactorStep({
  challenge,
  onBack,
  onExpired,
  onLocked,
  onSuccess,
}: ITwoFactorStepProps) {
  const verify = useVerifyTwoFactor()
  const resend = useResendTwoFactor()
  const expiry = useCountdown(challenge.expira_en)
  const resendWait = useCountdown(challenge.reenviar_en)
  const lockout = useCountdown()
  const [lockReason, setLockReason] = useState<string>()
  const [resendError, setResendError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setFocus,
    setError,
    reset,
    formState: { errors },
  } = useForm<TwoFactorFormValues>({
    resolver: zodResolver(twoFactorFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = ({ code }: TwoFactorFormValues) => {
    verify.mutate(
      { desafio: challenge.desafio, codigo: code },
      {
        onSuccess: () => onSuccess(),
        onError: (err) => {
          const data = parseApiError(err)
          const seconds = getRetryAfter(err)
          if (data?.motivo === AUTH_ERROR_REASONS.CHALLENGE_EXPIRED) {
            onExpired(data.error)
          } else if (data?.motivo === AUTH_ERROR_REASONS.ACCOUNT_LOCKED && seconds) {
            onLocked(seconds)
          } else if (seconds) {
            setLockReason(data?.motivo)
            lockout.start(seconds)
          } else if (data?.motivo === AUTH_ERROR_REASONS.WRONG_CODE) {
            setError(
              'code',
              { message: wrongCodeMessage(data.error, data.intentos_restantes) },
              { shouldFocus: true },
            )
          }
        },
      },
    )
  }

  const onResend = () => {
    setResendError(null)
    resend.mutate(challenge.desafio, {
      onSuccess: (result) => {
        expiry.start(result.expira_en)
        resendWait.start(result.reenviar_en)
        verify.reset()
        reset(DEFAULT_VALUES)
        setFocus('code')
        toast.success('Te enviamos un código nuevo.')
      },
      onError: (err) => {
        const data = parseApiError(err)
        const seconds = getRetryAfter(err)
        // 410 o 502 (envío fallido) anulan el desafío.
        if (
          data?.motivo === AUTH_ERROR_REASONS.CHALLENGE_EXPIRED ||
          data?.motivo === AUTH_ERROR_REASONS.SEND_FAILED
        ) {
          onExpired(data.error)
        } else if (data?.motivo === AUTH_ERROR_REASONS.ACCOUNT_LOCKED && seconds) {
          onLocked(seconds)
        } else if (seconds) {
          resendWait.start(seconds)
        } else {
          setResendError(getErrorMessage(err))
        }
      },
    })
  }

  // Código incorrecto va en el campo; vencido vuelve atrás; 429 es aviso de espera.
  const verifyMotivo = parseApiError(verify.error)?.motivo
  const showVerifyError =
    !!verify.error &&
    !getRetryAfter(verify.error) &&
    verifyMotivo !== AUTH_ERROR_REASONS.WRONG_CODE &&
    verifyMotivo !== AUTH_ERROR_REASONS.CHALLENGE_EXPIRED
  const generalError = showVerifyError ? getErrorMessage(verify.error) : resendError

  return (
    <>
      {(lockout.isRunning || generalError) && (
        <div className={styles.notices}>
          {lockout.isRunning && (
            <RetryAfterNotice reason={lockReason} remaining={lockout.remaining} />
          )}
          {generalError && <Callout tone="danger" icon={CircleAlert} title={generalError} />}
        </div>
      )}

      <form noValidate className={styles.form} onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <Field data-invalid={!!errors.code}>
            <FieldLabel htmlFor="code">Código de verificación</FieldLabel>
            <OtpCodeInput id="code" autoFocus aria-invalid={!!errors.code} {...register('code')} />
            <FieldDescription>
              {expiry.isRunning
                ? `El código vence en ${formatCountdown(expiry.remaining)}.`
                : 'El código venció. Pide uno nuevo.'}
            </FieldDescription>
            <FieldError errors={[errors.code]} />
          </Field>

          <Button
            type="submit"
            size="lg"
            className={formStyles.submit}
            disabled={verify.isPending || lockout.isRunning}
          >
            {verify.isPending ? (
              <>
                <Spinner aria-hidden />
                Verificando…
              </>
            ) : (
              'Verificar código'
            )}
          </Button>

          <div className={formStyles.secondaryActions}>
            <Button variant="ghost" size="sm" className={styles.backButton} onClick={onBack}>
              <ArrowLeft />
              Volver
            </Button>
            <Button
              variant="link"
              size="sm"
              onClick={onResend}
              disabled={resend.isPending || resendWait.isRunning}
            >
              {resendWait.isRunning
                ? `Reenviar código en ${formatCountdown(resendWait.remaining)}`
                : 'Reenviar código'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </>
  )
}
