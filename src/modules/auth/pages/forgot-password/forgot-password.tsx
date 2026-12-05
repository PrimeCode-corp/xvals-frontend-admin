import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'

import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'

import { AuthShell } from '../../components/AuthShell'
import { authFormStyles as formStyles } from '../../components/AuthShell.styles'
import { AUTH_ROUTES } from '../../constants/auth.routes'
import { useForgotPassword } from '../../hooks/useForgotPassword'
import { type ForgotPasswordFormValues, forgotPasswordFormSchema } from '../../types/auth.schemas'
import { forgotPasswordStyles as styles } from './forgot-password.styles'

const DEFAULT_VALUES: ForgotPasswordFormValues = { identificador: '' }

function BackToLogin() {
  return (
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
  )
}

export function ForgotPasswordPage() {
  // Los errores de red los notifica el toast del MutationCache: el backend siempre responde 200.
  const { mutate, isPending, data: message } = useForgotPassword()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  if (message) {
    return (
      <AuthShell title="Revisa tu correo">
        <div className={styles.body}>
          <Callout tone="success" icon={MailCheck}>
            {message}
          </Callout>
          <p className={formStyles.hint}>
            El enlace vence pronto. Si no lo ves, revisa la carpeta de spam.
          </p>
          <BackToLogin />
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Recupera tu acceso"
      description="Escribe tu usuario o tu correo y te enviaremos un enlace para crear una contraseña nueva."
    >
      <form
        noValidate
        className={styles.body}
        onSubmit={handleSubmit(({ identificador }) => mutate(identificador))}
      >
        <FieldGroup>
          <Field data-invalid={!!errors.identificador}>
            <FieldLabel htmlFor="identificador">Usuario o correo</FieldLabel>
            <Input
              id="identificador"
              autoComplete="username"
              autoFocus
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={!!errors.identificador}
              {...register('identificador')}
            />
            <FieldError errors={[errors.identificador]} />
          </Field>

          <Button type="submit" size="lg" className={formStyles.submit} disabled={isPending}>
            {isPending ? (
              <>
                <Spinner aria-hidden />
                Enviando…
              </>
            ) : (
              'Enviar enlace'
            )}
          </Button>
        </FieldGroup>
        <BackToLogin />
      </form>
    </AuthShell>
  )
}
