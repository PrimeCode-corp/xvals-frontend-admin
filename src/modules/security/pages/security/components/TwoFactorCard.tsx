import { useQueryClient } from '@tanstack/react-query'
import { CircleAlert, Info, MailWarning, ShieldCheck, ShieldOff } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage, parseApiError } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { RetryAfterNotice } from '@/shared/components/retry-after-notice'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Spinner } from '@/shared/components/ui/spinner'

import { SECURITY_ERROR_REASONS } from '../../../constants/security.constants'
import { securityKeys } from '../../../constants/security.keys'
import { useRequestTwoFactor } from '../../../hooks/useRequestTwoFactor'
import { useRetryLock } from '../../../hooks/useRetryLock'
import type { TwoFactorRequestResponse, TwoFactorStatus } from '../../../types/security.schemas'
import { securityCardStyles as styles } from '../security.styles'
import { DisableTwoFactorDialog } from './DisableTwoFactorDialog'
import { EnableTwoFactorForm } from './EnableTwoFactorForm'

interface ITwoFactorCardProps {
  status: TwoFactorStatus
}

/** Verificación en dos pasos por correo: estado, activar con código y desactivar. */
export function TwoFactorCard({ status }: ITwoFactorCardProps) {
  const queryClient = useQueryClient()
  const request = useRequestTwoFactor()
  const lock = useRetryLock()
  const [challenge, setChallenge] = useState<TwoFactorRequestResponse | null>(null)
  const [disableOpen, setDisableOpen] = useState(false)
  const [generalError, setGeneralError] = useState<string | null>(null)

  const onActivate = () => {
    setGeneralError(null)
    request.mutate(undefined, {
      onSuccess: setChallenge,
      onError: (error) => {
        if (lock.lockFrom(error)) return
        const motivo = parseApiError(error)?.motivo
        // Ya activa o sin correo: el estado de la tarjeta estaba desactualizado.
        if (
          motivo === SECURITY_ERROR_REASONS.ALREADY_ACTIVE ||
          motivo === SECURITY_ERROR_REASONS.NO_EMAIL
        ) {
          void queryClient.invalidateQueries({ queryKey: securityKeys.account() })
        }
        setGeneralError(getErrorMessage(error))
      },
    })
  }

  const renderBody = () => {
    if (status.activo) {
      return (
        <>
          <p className={styles.hint}>
            Cada vez que inicies sesión te pediremos el código que enviamos a{' '}
            <span className={styles.strong}>{status.destino ?? 'tu correo'}</span>.
          </p>
          {status.obligatorio ? (
            <Callout tone="info" icon={Info}>
              Tu organización exige la verificación en dos pasos, así que no se puede desactivar.
            </Callout>
          ) : (
            <div className={styles.actions}>
              <Button variant="destructive" onClick={() => setDisableOpen(true)}>
                <ShieldOff />
                Desactivar
              </Button>
            </div>
          )}
        </>
      )
    }

    if (!status.disponible) {
      return (
        <Callout tone="warning" icon={MailWarning} title="Primero registra un correo">
          El código se envía por correo. Agrega uno en Mis datos para poder activarla.
        </Callout>
      )
    }

    if (challenge) {
      return (
        <EnableTwoFactorForm
          challenge={challenge}
          onCancel={() => setChallenge(null)}
          onEnabled={() => setChallenge(null)}
        />
      )
    }

    return (
      <>
        <p className={styles.hint}>
          Además de tu contraseña, te pediremos un código enviado a{' '}
          <span className={styles.strong}>{status.destino ?? 'tu correo'}</span> al iniciar sesión.
        </p>
        {lock.isLocked && <RetryAfterNotice reason={lock.reason} remaining={lock.remaining} />}
        {generalError && !lock.isLocked && (
          <Callout tone="danger" icon={CircleAlert} title={generalError} />
        )}
        <div className={styles.actions}>
          <Button onClick={onActivate} disabled={request.isPending || lock.isLocked}>
            {request.isPending ? <Spinner aria-hidden /> : <ShieldCheck />}
            Activar verificación
          </Button>
        </div>
      </>
    )
  }

  return (
    <Card>
      <CardHeader className={styles.header}>
        <CardTitle>
          <ShieldCheck />
          Verificación en dos pasos
        </CardTitle>
        <CardDescription>
          Un código por correo protege tu cuenta si alguien sabe tu contraseña.
        </CardDescription>
      </CardHeader>
      <CardContent className={styles.content}>
        <div className={styles.status}>
          {status.activo ? (
            <ToneBadge tone="success" icon={ShieldCheck}>
              Activa
            </ToneBadge>
          ) : (
            <ToneBadge tone="neutral" icon={ShieldOff}>
              Inactiva
            </ToneBadge>
          )}
          {status.obligatorio && <ToneBadge tone="info">Obligatoria por la organización</ToneBadge>}
        </div>
        {renderBody()}
      </CardContent>

      <DisableTwoFactorDialog open={disableOpen} onOpenChange={setDisableOpen} />
    </Card>
  )
}
