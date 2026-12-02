import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, CircleAlert, LinkIcon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'

import { getErrorMessage, getNestedFieldErrors, parseApiError } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { PasswordInput } from '@/shared/components/password-input'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Spinner } from '@/shared/components/ui/spinner'

import { AuthShell } from '../../components/AuthShell'
import { authFormStyles as formStyles } from '../../components/AuthShell.styles'
import { AUTH_ROUTES } from '../../constants/auth.routes'
import { useResetPassword } from '../../hooks/useResetPassword'
import { useValidateResetToken } from '../../hooks/useValidateResetToken'
import { selectLogout, useAuthSessionStore } from '../../stores/auth.store'
import {
  type ResetLinkInfo,
  type ResetPasswordFormValues,
  resetPasswordFormSchema,
} from '../../types/auth.schemas'
import { AUTH_ERROR_REASONS } from '../../utils/auth-errors'
import type { LoginNoticeState } from '../../utils/redirect'
import { resetPasswordStyles as styles } from './reset-password.styles'

const DEFAULT_VALUES: ResetPasswordFormValues = { password: '', confirmation: '' }

const isLinkExpired = (error: unknown) =>
  parseApiError(error)?.motivo === AUTH_ERROR_REASONS.LINK_EXPIRED

function ExpiredLink() {
  return (
    <AuthShell
      title="El enlace venció"
      description="Por seguridad, los enlaces para crear o restablecer la contraseña vencen y sirven una sola vez. Pide uno nuevo con tu usuario o correo."
    >
      <div className={styles.body}>
        <Button
          size="lg"
          className={formStyles.submit}
          nativeButton={false}
          render={<Link to={AUTH_ROUTES.FORGOT_PASSWORD} />}
        >
          <LinkIcon />
          Pedir un enlace nuevo
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={styles.back}
          nativeButton={false}
          render={<Link to={AUTH_ROUTES.LOGIN} />}
        >
          <ArrowLeft />
          Volver a iniciar sesión
        </Button>
      </div>
    </AuthShell>
  )
}

interface IResetPasswordFormProps {
  token: string
  link: ResetLinkInfo
  onLinkExpired: () => void
}

function ResetPasswordForm({ token, link, onLinkExpired }: IResetPasswordFormProps) {
  // Invitación: el usuario nuevo crea su primera contraseña (no hay sesiones que cerrar).
  const isInvitation = link.tipo === 'invitacion'
  const navigate = useNavigate()
  const logout = useAuthSessionStore(selectLogout)
  const { mutate, isPending, error, reset: resetMutation } = useResetPassword()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = ({ password }: ResetPasswordFormValues) => {
    mutate(
      { token, password },
      {
        onSuccess: () => {
          // El backend revocó todas las sesiones del usuario: si había una abierta aquí, se
          // cierra (sin motivo "expired": el aviso es el de éxito).
          logout()
          const state: LoginNoticeState = {
            notice: isInvitation ? 'invitation-accepted' : 'password-reset',
          }
          navigate(AUTH_ROUTES.LOGIN, { replace: true, state })
        },
        onError: (err) => {
          if (isLinkExpired(err)) {
            onLinkExpired()
            return
          }
          // 400 con reglas de la contraseña: van en el campo y el enlace sigue sirviendo.
          const message = getNestedFieldErrors(err).password
          if (message) {
            setError('password', { message }, { shouldFocus: true })
            resetMutation()
          }
        },
      },
    )
  }

  return (
    <AuthShell
      title={isInvitation ? 'Crea tu contraseña' : 'Crea tu contraseña nueva'}
      description={
        isInvitation
          ? 'Te invitaron al panel. Elige la contraseña con la que vas a entrar.'
          : 'Al guardarla se cerrarán las sesiones abiertas en otros dispositivos.'
      }
    >
      <form noValidate className={styles.body} onSubmit={handleSubmit(onSubmit)}>
        {link.username && (
          <p className={styles.username}>
            Tu usuario: <strong className={styles.usernameValue}>{link.username}</strong>
          </p>
        )}
        {error && <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(error)} />}
        <FieldGroup>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password">Contraseña nueva</FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="new-password"
              autoFocus
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            <FieldError errors={[errors.password]} />
          </Field>

          <Field data-invalid={!!errors.confirmation}>
            <FieldLabel htmlFor="confirmation">Repite la contraseña</FieldLabel>
            <PasswordInput
              id="confirmation"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmation}
              {...register('confirmation')}
            />
            <FieldError errors={[errors.confirmation]} />
          </Field>

          <Button type="submit" size="lg" className={formStyles.submit} disabled={isPending}>
            {isPending ? (
              <>
                <Spinner aria-hidden />
                Guardando…
              </>
            ) : (
              'Guardar contraseña'
            )}
          </Button>
        </FieldGroup>
      </form>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const { token = '' } = useParams()
  const validation = useValidateResetToken(token)
  const [expired, setExpired] = useState(false)

  if (expired || isLinkExpired(validation.error)) return <ExpiredLink />

  if (validation.isPending) {
    return (
      <AuthShell title="Comprobando el enlace">
        <div className={styles.loading}>
          <Spinner aria-hidden />
          Un momento…
        </div>
      </AuthShell>
    )
  }

  if (validation.isError) {
    return (
      <AuthShell title="No pudimos comprobar el enlace">
        <div className={styles.body}>
          <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(validation.error)} />
          <Button size="lg" className={formStyles.submit} onClick={() => void validation.refetch()}>
            Reintentar
          </Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <ResetPasswordForm
      token={token}
      link={validation.data}
      onLinkExpired={() => setExpired(true)}
    />
  )
}
