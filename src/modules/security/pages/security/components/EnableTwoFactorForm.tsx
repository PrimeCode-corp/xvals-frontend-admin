import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Info } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage, parseApiError } from '@/shared/api-client'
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

import { SECURITY_ERROR_REASONS } from '../../../constants/security.constants'
import { useConfirmTwoFactor } from '../../../hooks/useConfirmTwoFactor'
import { useRequestTwoFactor } from '../../../hooks/useRequestTwoFactor'
import { useRetryLock } from '../../../hooks/useRetryLock'
import {
  type TwoFactorCodeFormValues,
  twoFactorCodeFormSchema,
  type TwoFactorRequestResponse,
} from '../../../types/security.schemas'
import { securityCardStyles as styles } from '../security.styles'

const DEFAULT_VALUES: TwoFactorCodeFormValues = { codigo: '' }

function wrongCodeMessage(message: string, remaining: number | undefined) {
  if (remaining === undefined) return message
  return remaining === 1
    ? `${message} Te queda 1 intento.`
    : `${message} Te quedan ${remaining} intentos.`
}

interface IEnableTwoFactorFormProps {
  challenge: TwoFactorRequestResponse
  onCancel: () => void
  onEnabled: () => void
}

/** Segundo paso de la activación: el código que llegó al correo. */
export function EnableTwoFactorForm({ challenge, onCancel, onEnabled }: IEnableTwoFactorFormProps) {
  const confirm = useConfirmTwoFactor()
  const resend = useRequestTwoFactor()
  const lock = useRetryLock()
  const expiry = useCountdown(challenge.expira_en)
  const resendWait = useCountdown(challenge.reenviar_en)
  const [destino, setDestino] = useState(challenge.destino)
  const [notice, setNotice] = useState<string | null>(null)
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<TwoFactorCodeFormValues>({
    resolver: zodResolver(twoFactorCodeFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = ({ codigo }: TwoFactorCodeFormValues) => {
    setGeneralError(null)
    setNotice(null)
    confirm.mutate(codigo, {
      onSuccess: () => {
        toast.success('Activaste la verificación en dos pasos.')
        onEnabled()
      },
      onError: (error) => {
        if (lock.lockFrom(error)) return
        const data = parseApiError(error)
        if (data?.motivo === SECURITY_ERROR_REASONS.CODE_EXPIRED) {
          // Vencido o intentos agotados: hay que pedir otro código (ya se puede reenviar).
          reset(DEFAULT_VALUES)
          resendWait.start(0)
          setNotice(`${data.error} Pide un código nuevo.`)
        } else if (data?.motivo === SECURITY_ERROR_REASONS.WRONG_CODE) {
          setError(
            'codigo',
            { message: wrongCodeMessage(data.error, data.intentos_restantes) },
            { shouldFocus: true },
          )
        } else {
          setGeneralError(getErrorMessage(error))
        }
      },
    })
  }

  const onResend = () => {
    setGeneralError(null)
    setNotice(null)
    resend.mutate(undefined, {
      onSuccess: (result) => {
        setDestino(result.destino)
        expiry.start(result.expira_en)
        resendWait.start(result.reenviar_en)
        reset(DEFAULT_VALUES)
        setFocus('codigo')
        toast.success('Te enviamos un código nuevo.')
      },
      onError: (error) => {
        const seconds = parseApiError(error)?.reintentar_en
        if (seconds) resendWait.start(seconds)
        else setGeneralError(getErrorMessage(error))
      },
    })
  }

  return (
    <form noValidate className={styles.form} onSubmit={handleSubmit(onSubmit)}>
      <p className={styles.hint}>
        Enviamos un código de 6 dígitos a <span className={styles.strong}>{destino}</span>.
      </p>

      {lock.isLocked && <RetryAfterNotice reason={lock.reason} remaining={lock.remaining} />}
      {notice && <Callout tone="info" icon={Info} title={notice} />}
      {generalError && !lock.isLocked && (
        <Callout tone="danger" icon={CircleAlert} title={generalError} />
      )}

      <FieldGroup>
        <Field data-invalid={!!errors.codigo}>
          <FieldLabel htmlFor="two-factor-code">Código de verificación</FieldLabel>
          <OtpCodeInput
            id="two-factor-code"
            autoFocus
            aria-invalid={!!errors.codigo}
            {...register('codigo')}
          />
          <FieldDescription>
            {expiry.isRunning
              ? `El código vence en ${formatCountdown(expiry.remaining)}.`
              : 'El código venció. Pide uno nuevo.'}
          </FieldDescription>
          <FieldError errors={[errors.codigo]} />
        </Field>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onResend}
            disabled={resend.isPending || resendWait.isRunning}
          >
            {resendWait.isRunning
              ? `Reenviar código en ${formatCountdown(resendWait.remaining)}`
              : 'Reenviar código'}
          </Button>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" disabled={confirm.isPending || lock.isLocked}>
            {confirm.isPending && <Spinner aria-hidden />}
            Activar
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}
