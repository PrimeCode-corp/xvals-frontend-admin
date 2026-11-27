import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate } from 'react-router'

import { Button } from '@/shared/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

import { useLogin } from '../../hooks/useLogin'
import { type LoginFormValues, loginFormSchema } from '../../types/auth.schemas'
import { getRedirectPath } from '../../utils/redirect'
import { loginStyles as styles } from './login.styles'

const DEFAULT_VALUES: LoginFormValues = { email: '', password: '' }

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { mutate, isPending } = useLogin()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: DEFAULT_VALUES,
  })

  // Los errores del servidor los notifica el MutationCache con un toast.
  const onSubmit = (values: LoginFormValues) => {
    mutate(values, {
      onSuccess: () => navigate(getRedirectPath(location.state), { replace: true }),
    })
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Iniciar sesión</h1>
        <p className={styles.subtitle}>Ingresa tus credenciales para continuar.</p>
      </header>

      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            <FieldError errors={[errors.email]} />
          </Field>

          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password">Contraseña</FieldLabel>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            <FieldError errors={[errors.password]} />
          </Field>

          <Button type="submit" disabled={isPending}>
            {isPending ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </FieldGroup>
      </form>
    </section>
  )
}
