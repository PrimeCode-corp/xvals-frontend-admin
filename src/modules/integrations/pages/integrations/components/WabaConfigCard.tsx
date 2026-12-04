import { zodResolver } from '@hookform/resolvers/zod'
import {
  CircleAlert,
  CircleCheck,
  Eye,
  EyeOff,
  KeyRound,
  MessageCircle,
  Save,
  ShieldCheck,
  TriangleAlert,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardAction,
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/shared/components/ui/input-group'
import { Spinner } from '@/shared/components/ui/spinner'

import { DEFAULT_WABA_TEMPLATE } from '../../../constants/integrations.routes'
import { useSaveWabaConfig, useTestWaba, useWabaConfig } from '../../../hooks/useWabaConfig'
import {
  type WabaConfig,
  type WabaConfigFormValues,
  wabaConfigFormSchema,
} from '../../../types/integrations.schemas'
import { integrationsStyles as styles } from '../integrations.styles'

/** Hay un token guardado. Un backend anterior no manda `has_token`: se deduce del enmascarado. */
function hasSavedToken(config: WabaConfig | null | undefined): boolean {
  return Boolean(config?.has_token ?? config?.access_token_masked)
}

/** El token nunca llega del backend: el campo siempre arranca vacío (vacío = conservar el guardado). */
function toFormValues(config: WabaConfig | null | undefined): WabaConfigFormValues {
  return {
    has_saved_token: hasSavedToken(config),
    waba_id: config?.waba_id ?? '',
    phone_number_id: config?.phone_number_id ?? '',
    access_token: '',
    template_name: config?.template_name || DEFAULT_WABA_TEMPLATE.TEMPLATE_NAME,
    language_code: config?.language_code || DEFAULT_WABA_TEMPLATE.LANGUAGE_CODE,
  }
}

/** Credenciales de WhatsApp Business (Meta Cloud API). */
export function WabaConfigCard() {
  const { data: config, isPending } = useWabaConfig()
  const test = useTestWaba()

  // El badge refleja la última prueba si la hubo; si no, lo guardado en el backend.
  const verified = test.isSuccess || (!test.isError && Boolean(config?.verificado))

  return (
    <Card>
      <CardHeader className={styles.cardHeader}>
        <CardTitle className={styles.cardTitle}>
          <MessageCircle /> WhatsApp Business (Meta)
        </CardTitle>
        <CardDescription>Se guardan en la base de datos del backend.</CardDescription>
        <CardAction>
          {verified ? (
            <ToneBadge tone="success" icon={ShieldCheck}>
              Verificado
            </ToneBadge>
          ) : (
            <ToneBadge tone="warning" icon={TriangleAlert}>
              Sin verificar
            </ToneBadge>
          )}
        </CardAction>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <div className={styles.loading}>
            <Spinner /> Cargando configuración…
          </div>
        ) : (
          // Se monta con los datos ya cargados: los defaultValues quedan completos desde el inicio.
          <WabaConfigForm config={config} test={test} />
        )}
      </CardContent>
    </Card>
  )
}

interface IWabaConfigFormProps {
  config: WabaConfig | undefined
  test: ReturnType<typeof useTestWaba>
}

function WabaConfigForm({ config, test }: IWabaConfigFormProps) {
  const save = useSaveWabaConfig()
  const [showToken, setShowToken] = useState(false)
  const savedToken = hasSavedToken(config)

  const {
    register,
    handleSubmit,
    control,
    getValues,
    reset,
    formState: { errors },
  } = useForm<WabaConfigFormValues>({
    resolver: zodResolver(wabaConfigFormSchema),
    defaultValues: toFormValues(config),
  })

  const [phoneNumberId, accessToken] = useWatch({
    control,
    name: ['phone_number_id', 'access_token'],
  })

  const onSubmit = ({ has_saved_token: _ignored, access_token, ...rest }: WabaConfigFormValues) => {
    // El token solo viaja si se escribió uno nuevo: omitirlo conserva el guardado.
    save.mutate(access_token ? { ...rest, access_token } : rest, {
      onSuccess: (next) => {
        // El token recién escrito no se queda en el formulario: ya está guardado y no se vuelve a mostrar.
        reset(
          next ? toFormValues(next) : { ...getValues(), access_token: '', has_saved_token: true },
        )
        setShowToken(false)
      },
    })
  }

  const onTest = () => {
    const { phone_number_id, access_token } = getValues()
    const token = access_token.trim()
    // Sin token nuevo, el backend prueba con el guardado.
    test.mutate({ phone_number_id, ...(token ? { access_token: token } : {}) })
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup className={styles.formGrid}>
        <Field data-invalid={!!errors.waba_id}>
          <FieldLabel htmlFor="waba_id">WABA ID</FieldLabel>
          <Input
            id="waba_id"
            className={styles.mono}
            placeholder="104928374659123"
            aria-invalid={!!errors.waba_id}
            {...register('waba_id')}
          />
          <FieldDescription>ID de la cuenta en Meta Business Manager</FieldDescription>
          <FieldError errors={[errors.waba_id]} />
        </Field>

        <Field data-invalid={!!errors.phone_number_id}>
          <FieldLabel htmlFor="phone_number_id">Phone Number ID *</FieldLabel>
          <Input
            id="phone_number_id"
            className={styles.mono}
            placeholder="108293748291039"
            aria-invalid={!!errors.phone_number_id}
            {...register('phone_number_id')}
          />
          <FieldDescription>ID del número emisor</FieldDescription>
          <FieldError errors={[errors.phone_number_id]} />
        </Field>

        <Field data-invalid={!!errors.access_token} className={styles.span2}>
          <FieldLabel htmlFor="access_token">
            Access token permanente{savedToken ? '' : ' *'}
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <KeyRound />
            </InputGroupAddon>
            <InputGroupInput
              id="access_token"
              type={showToken ? 'text' : 'password'}
              className={styles.mono}
              placeholder={savedToken ? '•••••••• (sin cambios)' : 'EAA…'}
              autoComplete="off"
              aria-invalid={!!errors.access_token}
              {...register('access_token')}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                onClick={() => setShowToken((v) => !v)}
                aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
              >
                {showToken ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          <FieldDescription>
            {savedToken ? (
              <>
                {config?.access_token_masked ? (
                  <>
                    Token guardado:{' '}
                    <code className={styles.code}>{config.access_token_masked}</code>.
                  </>
                ) : (
                  'Hay un token guardado.'
                )}{' '}
                Déjalo vacío para conservarlo; no se vuelve a mostrar completo.
              </>
            ) : (
              <>
                Token de usuario del sistema con permiso{' '}
                <code className={styles.code}>whatsapp_business_messaging</code>. Se guarda en el
                backend y no se vuelve a mostrar completo.
              </>
            )}
          </FieldDescription>
          <FieldError errors={[errors.access_token]} />
        </Field>

        <Field data-invalid={!!errors.template_name}>
          <FieldLabel htmlFor="template_name">Nombre de la plantilla</FieldLabel>
          <Input
            id="template_name"
            className={styles.mono}
            placeholder={DEFAULT_WABA_TEMPLATE.TEMPLATE_NAME}
            aria-invalid={!!errors.template_name}
            {...register('template_name')}
          />
          <FieldDescription>Exactamente como figura en Meta Business Suite</FieldDescription>
          <FieldError errors={[errors.template_name]} />
        </Field>

        <Field data-invalid={!!errors.language_code}>
          <FieldLabel htmlFor="language_code">Código de idioma</FieldLabel>
          <Input
            id="language_code"
            className={styles.mono}
            placeholder={DEFAULT_WABA_TEMPLATE.LANGUAGE_CODE}
            aria-invalid={!!errors.language_code}
            {...register('language_code')}
          />
          <FieldDescription>
            Ej. <code className={styles.code}>es</code>, <code className={styles.code}>es_PE</code>,{' '}
            <code className={styles.code}>es_LA</code>
          </FieldDescription>
          <FieldError errors={[errors.language_code]} />
        </Field>
      </FieldGroup>

      {test.isSuccess && (
        <div className={styles.result}>
          <Callout tone="success" icon={CircleCheck} title="Meta validó las credenciales">
            <dl className={styles.kvList}>
              <dt className={styles.kvTerm}>Nombre verificado</dt>
              <dd>{test.data.data?.verified_name}</dd>
              <dt className={styles.kvTerm}>Número</dt>
              <dd>{test.data.data?.display_phone_number}</dd>
              <dt className={styles.kvTerm}>Calidad</dt>
              <dd>{test.data.data?.quality_rating}</dd>
            </dl>
          </Callout>
        </div>
      )}
      {test.isError && (
        <div className={styles.result}>
          <Callout tone="danger" icon={CircleAlert} title="Meta rechazó la verificación">
            {getErrorMessage(test.error)}
          </Callout>
        </div>
      )}

      <div className={styles.actions}>
        <Button
          type="button"
          variant="outline"
          onClick={onTest}
          disabled={test.isPending || !phoneNumberId || !(accessToken || savedToken)}
        >
          {test.isPending ? <Spinner /> : <Zap />} Probar conexión
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Spinner /> : <Save />} Guardar credenciales
        </Button>
      </div>
    </form>
  )
}
