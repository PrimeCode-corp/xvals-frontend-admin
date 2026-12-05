import { CircleCheck, Info } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

import { Callout } from '@/shared/components/callout'

import { AuthShell } from '../../components/AuthShell'
import { selectLogoutReason, useAuthSessionStore } from '../../stores/auth.store'
import type { TwoFactorChallenge } from '../../types/auth.schemas'
import { AUTH_ERROR_REASONS } from '../../utils/auth-errors'
import { getLoginNotice, getRedirectPath } from '../../utils/redirect'
import { CredentialsStep, type ILockout } from './components/CredentialsStep'
import { TwoFactorStep } from './components/TwoFactorStep'
import { loginStyles as styles } from './login.styles'

type LoginStep = { kind: 'credentials' } | { kind: 'code'; challenge: TwoFactorChallenge }

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const logoutReason = useAuthSessionStore(selectLogoutReason)
  const notice = getLoginNotice(location.state)

  const [step, setStep] = useState<LoginStep>({ kind: 'credentials' })
  const [username, setUsername] = useState('')
  const [challengeEnded, setChallengeEnded] = useState<string | null>(null)
  const [lockout, setLockout] = useState<ILockout | null>(null)

  // `location.state` sigue intacto entre pasos: se vuelve a la ruta de origen.
  const goToApp = () => navigate(getRedirectPath(location.state), { replace: true })

  if (step.kind === 'code') {
    return (
      <AuthShell
        title="Revisa tu correo"
        description={
          <>
            Enviamos un código de 6 dígitos a{' '}
            <span className={styles.destination}>{step.challenge.destino}</span>.
          </>
        }
      >
        <TwoFactorStep
          key={step.challenge.desafio}
          challenge={step.challenge}
          onSuccess={goToApp}
          onBack={() => setStep({ kind: 'credentials' })}
          onExpired={(message) => {
            setChallengeEnded(message)
            setStep({ kind: 'credentials' })
          }}
          onLocked={(seconds) => {
            setLockout({ reason: AUTH_ERROR_REASONS.ACCOUNT_LOCKED, seconds })
            setStep({ kind: 'credentials' })
          }}
        />
      </AuthShell>
    )
  }

  const hasNotices = logoutReason === 'expired' || notice !== null || challengeEnded !== null

  return (
    <AuthShell title="Iniciar sesión" description="Entra al panel para gestionar tu evento.">
      <CredentialsStep
        defaultUsername={username}
        initialLockout={lockout}
        onSuccess={goToApp}
        onChallenge={(challenge, name) => {
          setUsername(name)
          setChallengeEnded(null)
          setLockout(null)
          setStep({ kind: 'code', challenge })
        }}
        notices={
          hasNotices && (
            <>
              {logoutReason === 'expired' && (
                <Callout tone="info" icon={Info}>
                  Tu sesión expiró. Vuelve a iniciar sesión.
                </Callout>
              )}
              {notice === 'password-reset' && (
                <Callout tone="success" icon={CircleCheck}>
                  Actualizamos tu contraseña. Ya puedes iniciar sesión con la nueva.
                </Callout>
              )}
              {notice === 'invitation-accepted' && (
                <Callout tone="success" icon={CircleCheck}>
                  Tu contraseña quedó lista. Ya puedes iniciar sesión con tu usuario.
                </Callout>
              )}
              {challengeEnded !== null && (
                <Callout tone="info" icon={Info} title={challengeEnded}>
                  Ingresa de nuevo tu contraseña para recibir otro código.
                </Callout>
              )}
            </>
          )
        }
      />
    </AuthShell>
  )
}
