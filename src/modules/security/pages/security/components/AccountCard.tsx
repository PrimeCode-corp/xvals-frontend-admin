import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Save, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import { ROLE_LABELS } from '@/shared/permissions'
import { formatDateTime } from '@/shared/utils/format-date'

import { useRetryLock } from '../../../hooks/useRetryLock'
import { useUpdateAccount } from '../../../hooks/useUpdateAccount'
import {
  type Account,
  type AccountFormValues,
  accountFormSchema,
  type UpdateAccountRequest,
} from '../../../types/security.schemas'
import { applyServerFieldErrors } from '../../../utils/server-errors'
import { securityCardStyles as styles } from '../security.styles'

const FORM_FIELDS = ['nombres', 'apellidos', 'email', 'password_actual'] as const

const toFormValues = (account: Account): AccountFormValues => ({
  nombres: account.nombres,
  apellidos: account.apellidos,
  email: account.email,
  password_actual: '',
})

interface IAccountCardProps {
  account: Account
}

/** Mis datos: identidad de solo lectura y edición de nombres, apellidos y correo. */
export function AccountCard({ account }: IAccountCardProps) {
  const update = useUpdateAccount()
  const lock = useRetryLock()
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    defaultValues: toFormValues(account),
  })

  const email = useWatch({ control, name: 'email' })
  // El backend no distingue mayúsculas: "Ana@Example.com" no es un cambio. Con dos pasos activo
  // el correo no se puede cambiar (va en solo lectura y no se envía).
  const emailChanged =
    account.email_editable && email.trim().toLowerCase() !== account.email.toLowerCase()
  const emailLockedNote = account.dos_pasos.obligatorio
    ? 'La verificación en dos pasos es obligatoria: pide a otro administrador que actualice tu correo.'
    : 'Para cambiar el correo, primero desactiva la verificación en dos pasos. Podrás activarla otra vez con el correo nuevo.'

  const onSubmit = (values: AccountFormValues) => {
    setGeneralError(null)
    const payload: UpdateAccountRequest = { nombres: values.nombres, apellidos: values.apellidos }
    if (emailChanged) {
      // Mismo orden que el backend: primero el correo, después la contraseña.
      if (!values.email) {
        setError('email', { message: 'El correo no puede quedar vacío' }, { shouldFocus: true })
        return
      }
      if (!values.password_actual) {
        setError(
          'password_actual',
          { message: 'Ingresa tu contraseña actual para cambiar el correo' },
          { shouldFocus: true },
        )
        return
      }
      payload.email = values.email
      payload.password_actual = values.password_actual
    }

    update.mutate(payload, {
      onSuccess: (saved) => {
        reset(toFormValues(saved))
        toast.success('Guardamos tus datos.')
      },
      onError: (error) => {
        if (lock.lockFrom(error)) return
        if (applyServerFieldErrors(error, setError, FORM_FIELDS)) return
        setGeneralError(getErrorMessage(error))
      },
    })
  }

  return (
    <Card>
      <CardHeader className={styles.header}>
        <CardTitle>
          <UserRound />
          Mis datos
        </CardTitle>
        <CardDescription>
          Tu nombre aparece en el panel; el correo recibe los códigos.
        </CardDescription>
      </CardHeader>
      <CardContent className={styles.content}>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt className={styles.factLabel}>Usuario</dt>
            <dd className={styles.factValue}>{account.username}</dd>
          </div>
          <div className={styles.fact}>
            <dt className={styles.factLabel}>Rol</dt>
            <dd className={styles.factValue}>{ROLE_LABELS[account.rol]}</dd>
          </div>
          <div className={styles.fact}>
            <dt className={styles.factLabel}>Registrado</dt>
            <dd className={styles.factValue}>{formatDateTime(account.fecha_registro)}</dd>
          </div>
          <div className={styles.fact}>
            <dt className={styles.factLabel}>Último acceso</dt>
            <dd className={styles.factValue}>
              {account.ultimo_acceso ? formatDateTime(account.ultimo_acceso) : 'Sin registro'}
            </dd>
          </div>
        </dl>

        {lock.isLocked && <RetryAfterNotice reason={lock.reason} remaining={lock.remaining} />}
        {generalError && !lock.isLocked && (
          <Callout tone="danger" icon={CircleAlert} title={generalError} />
        )}

        <form noValidate className={styles.form} onSubmit={handleSubmit(onSubmit)}>
          <FieldGroup>
            <div className={styles.row}>
              <Field data-invalid={!!errors.nombres}>
                <FieldLabel htmlFor="account-nombres">Nombres</FieldLabel>
                <Input
                  id="account-nombres"
                  autoComplete="given-name"
                  aria-invalid={!!errors.nombres}
                  {...register('nombres')}
                />
                <FieldError errors={[errors.nombres]} />
              </Field>
              <Field data-invalid={!!errors.apellidos}>
                <FieldLabel htmlFor="account-apellidos">Apellidos</FieldLabel>
                <Input
                  id="account-apellidos"
                  autoComplete="family-name"
                  aria-invalid={!!errors.apellidos}
                  {...register('apellidos')}
                />
                <FieldError errors={[errors.apellidos]} />
              </Field>
            </div>

            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="account-email">Correo</FieldLabel>
              <Input
                id="account-email"
                type="email"
                autoComplete="email"
                readOnly={!account.email_editable}
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              {!account.email_editable && <FieldDescription>{emailLockedNote}</FieldDescription>}
              <FieldError errors={[errors.email]} />
            </Field>

            {emailChanged && (
              <Field data-invalid={!!errors.password_actual}>
                <FieldLabel htmlFor="account-password">Contraseña actual</FieldLabel>
                <PasswordInput
                  id="account-password"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password_actual}
                  {...register('password_actual')}
                />
                <FieldDescription>Para cambiar el correo confirma que eres tú.</FieldDescription>
                <FieldError errors={[errors.password_actual]} />
              </Field>
            )}

            <div className={styles.actions}>
              <Button type="submit" disabled={!isDirty || update.isPending || lock.isLocked}>
                {update.isPending ? <Spinner aria-hidden /> : <Save />}
                Guardar datos
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
