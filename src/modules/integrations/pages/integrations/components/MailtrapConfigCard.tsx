import { zodResolver } from '@hookform/resolvers/zod'
import {
  CircleAlert,
  CircleCheck,
  Copy,
  Eye,
  EyeOff,
  FileCog,
  FlaskConical,
  Globe,
  ImageIcon,
  Info,
  KeyRound,
  Mail,
  Rocket,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { getErrorMessage, getFieldErrors } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { IconTile } from '@/shared/components/icon-tile'
import { ToneBadge } from '@/shared/components/tone-badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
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
  FieldLegend,
  FieldSet,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/shared/components/ui/input-group'
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
import { Spinner } from '@/shared/components/ui/spinner'
import { copyToClipboard } from '@/shared/utils/clipboard'

import { DEFAULT_MAILTRAP_SENDER_NAME } from '../../../constants/integrations.routes'
import {
  useDeleteMailtrapConfig,
  useMailtrapConfig,
  useSaveMailtrapConfig,
  useTestMailtrap,
} from '../../../hooks/useMailtrapConfig'
import {
  type MailtrapBimi,
  type MailtrapConfigFormValues,
  mailtrapConfigFormSchema,
  type MailtrapConfigResponse,
  type MailtrapState,
  type MailtrapTestFormValues,
  mailtrapTestFormSchema,
} from '../../../types/integrations.schemas'
import { integrationsStyles as styles } from '../integrations.styles'

const FORM_FIELDS = [
  'api_token',
  'sender_email',
  'sender_name',
  'use_sandbox',
  'inbox_id',
  'foto_perfil_url',
] as const

function toFormValues(response: MailtrapConfigResponse | undefined): MailtrapConfigFormValues {
  const config = response?.config
  return {
    has_saved_token: Boolean(config?.has_token),
    api_token: '',
    sender_email: config?.sender_email ?? '',
    sender_name: config ? (config.sender_name ?? '') : DEFAULT_MAILTRAP_SENDER_NAME,
    use_sandbox: config?.use_sandbox ?? true,
    inbox_id: config?.inbox_id != null ? String(config.inbox_id) : '',
    foto_perfil_url: config?.foto_perfil_url ?? '',
  }
}

function StatusBadge({ state }: { state: MailtrapState | null | undefined }) {
  if (!state?.configured) {
    return (
      <ToneBadge tone="danger" icon={TriangleAlert}>
        Sin configurar
      </ToneBadge>
    )
  }
  if (state.verified) {
    return (
      <ToneBadge tone="success" icon={ShieldCheck}>
        Verificado
      </ToneBadge>
    )
  }
  return (
    <ToneBadge tone="warning">{state.sandbox ? 'Sandbox' : 'Producción'} · sin probar</ToneBadge>
  )
}

/** Credenciales de Mailtrap para enviar las invitaciones por correo. */
export function MailtrapConfigCard() {
  const { data, isPending } = useMailtrapConfig()

  return (
    <Card>
      <CardHeader className={styles.cardHeader}>
        <CardTitle className={styles.cardTitle}>
          <Mail /> Correo electrónico (Mailtrap)
        </CardTitle>
        <CardDescription>Credenciales para enviar las invitaciones por correo.</CardDescription>
        <CardAction>
          <StatusBadge state={data?.estado} />
        </CardAction>
      </CardHeader>

      {isPending ? (
        <CardContent className={styles.loading}>
          <Spinner /> Cargando configuración…
        </CardContent>
      ) : (
        <>
          <CardContent>
            <MailtrapConfigForm response={data} />
          </CardContent>
          <CardContent className={styles.testBox}>
            <MailtrapTestForm response={data} />
          </CardContent>
        </>
      )}
    </Card>
  )
}

function MailtrapConfigForm({ response }: { response: MailtrapConfigResponse | undefined }) {
  const save = useSaveMailtrapConfig()
  const remove = useDeleteMailtrapConfig()
  const [showToken, setShowToken] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<MailtrapConfigFormValues>({
    resolver: zodResolver(mailtrapConfigFormSchema),
    defaultValues: toFormValues(response),
  })

  const useSandbox = useWatch({ control, name: 'use_sandbox' })
  const fotoPerfil = useWatch({ control, name: 'foto_perfil_url' })
  const savedConfig = response?.config
  const fromEnv = response?.estado?.source === 'env' && response.estado.configured

  const applyResponse = (next: MailtrapConfigResponse) => {
    reset(toFormValues(next))
    setShowToken(false)
  }

  const onSubmit = ({ has_saved_token: _ignored, ...payload }: MailtrapConfigFormValues) => {
    save.mutate(payload, {
      onSuccess: applyResponse,
      onError: (error) => {
        // El backend indica qué campos fallan: se marcan en el formulario.
        for (const [field, message] of Object.entries(getFieldErrors(error))) {
          const name = FORM_FIELDS.find((f) => f === field)
          if (name) setError(name, { message })
        }
      },
    })
  }

  const onDelete = () => {
    remove.mutate(undefined, {
      onSuccess: (next) => {
        applyResponse(next)
        setConfirmDelete(false)
      },
    })
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <FieldGroup>
        {fromEnv && (
          <Callout
            tone="info"
            icon={FileCog}
            title="Se están usando las variables del archivo .env"
          >
            Si guardas credenciales aquí, tendrán prioridad sobre el .env.
          </Callout>
        )}

        <FieldSet>
          <FieldLegend variant="label">Modo de envío</FieldLegend>
          <Controller
            control={control}
            name="use_sandbox"
            render={({ field }) => (
              <RadioGroup
                className={styles.modeGroup}
                value={field.value ? 'sandbox' : 'produccion'}
                onValueChange={(value) => field.onChange(value === 'sandbox')}
              >
                <label className={styles.modeOption}>
                  <RadioGroupItem value="sandbox" className={styles.modeRadio} />
                  <IconTile icon={FlaskConical} tone="warning" />
                  <span className={styles.modeText}>
                    <span className={styles.modeTitle}>Sandbox (pruebas)</span>
                    <span className={styles.modeHint}>
                      Los correos llegan a tu bandeja de pruebas de Mailtrap, no al invitado.
                    </span>
                  </span>
                </label>
                <label className={styles.modeOption}>
                  <RadioGroupItem value="produccion" className={styles.modeRadio} />
                  <IconTile icon={Rocket} tone="success" />
                  <span className={styles.modeText}>
                    <span className={styles.modeTitle}>Producción (envío real)</span>
                    <span className={styles.modeHint}>
                      Llega al correo del invitado. Requiere un dominio verificado.
                    </span>
                  </span>
                </label>
              </RadioGroup>
            )}
          />
        </FieldSet>

        <div className={styles.formGrid}>
          <Field data-invalid={!!errors.api_token} className={styles.span2}>
            <FieldLabel htmlFor="mt_token">
              Token de API{savedConfig?.has_token ? '' : ' *'}
            </FieldLabel>
            <InputGroup>
              <InputGroupAddon>
                <KeyRound />
              </InputGroupAddon>
              <InputGroupInput
                id="mt_token"
                type={showToken ? 'text' : 'password'}
                autoComplete="off"
                className={styles.mono}
                placeholder={
                  savedConfig?.has_token
                    ? '•••••••• (sin cambios)'
                    : 'Pega aquí tu token de Mailtrap'
                }
                aria-invalid={!!errors.api_token}
                {...register('api_token')}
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
              {savedConfig?.has_token ? (
                <>
                  Token guardado:{' '}
                  <code className={styles.code}>{savedConfig.api_token_masked}</code>. Déjalo vacío
                  para conservarlo.
                </>
              ) : (
                'Se guarda en el backend y no se vuelve a mostrar completo.'
              )}
            </FieldDescription>
            <FieldError errors={[errors.api_token]} />
          </Field>

          <Field data-invalid={!!errors.sender_email}>
            <FieldLabel htmlFor="mt_sender">Correo remitente *</FieldLabel>
            <Input
              id="mt_sender"
              type="email"
              placeholder="invitaciones@tudominio.com"
              aria-invalid={!!errors.sender_email}
              {...register('sender_email')}
            />
            <FieldDescription>
              {useSandbox
                ? 'En Sandbox puede ser cualquiera.'
                : 'Debe ser de tu dominio verificado en Mailtrap.'}
            </FieldDescription>
            <FieldError errors={[errors.sender_email]} />
          </Field>

          <Field data-invalid={!!errors.sender_name}>
            <FieldLabel htmlFor="mt_name">Nombre del remitente</FieldLabel>
            <Input
              id="mt_name"
              placeholder="XV de Amanda"
              aria-invalid={!!errors.sender_name}
              {...register('sender_name')}
            />
            <FieldDescription>Lo que ve el invitado en su bandeja.</FieldDescription>
            <FieldError errors={[errors.sender_name]} />
          </Field>

          {useSandbox && (
            <Field data-invalid={!!errors.inbox_id}>
              <FieldLabel htmlFor="mt_inbox">Inbox ID *</FieldLabel>
              <Input
                id="mt_inbox"
                inputMode="numeric"
                className={styles.mono}
                placeholder="123456"
                aria-invalid={!!errors.inbox_id}
                {...register('inbox_id')}
              />
              <FieldDescription>
                Número en la URL del inbox:{' '}
                <code className={styles.code}>…/inboxes/123456/messages</code>
              </FieldDescription>
              <FieldError errors={[errors.inbox_id]} />
            </Field>
          )}

          <Field data-invalid={!!errors.foto_perfil_url} className={styles.span2}>
            <FieldLabel htmlFor="mt_foto">Foto de perfil del remitente</FieldLabel>
            <div className={styles.avatarRow}>
              <span className={styles.avatar} aria-hidden="true">
                {fotoPerfil && /^https:\/\//i.test(fotoPerfil) ? (
                  <img src={fotoPerfil} alt="" className={styles.avatarImg} />
                ) : (
                  <ImageIcon />
                )}
              </span>
              <Input
                id="mt_foto"
                type="url"
                inputMode="url"
                placeholder="https://tudominio.com/logo.svg"
                aria-invalid={!!errors.foto_perfil_url}
                {...register('foto_perfil_url')}
              />
            </div>
            <FieldDescription>
              Gmail, Yahoo y Apple Mail muestran la foto con BIMI: logo en SVG (Tiny PS) publicado
              por https y un registro DNS en el dominio del remitente. Mailtrap no tiene foto de
              perfil propia.
            </FieldDescription>
            <FieldError errors={[errors.foto_perfil_url]} />
          </Field>
        </div>

        {savedConfig?.foto_perfil_bimi && <BimiRecords bimi={savedConfig.foto_perfil_bimi} />}
      </FieldGroup>

      <div className={styles.actions}>
        {savedConfig && (
          <Button
            type="button"
            variant="destructive"
            className={styles.actionsStart}
            onClick={() => setConfirmDelete(true)}
            disabled={remove.isPending}
          >
            {remove.isPending ? <Spinner /> : <Trash2 />} Quitar del panel
          </Button>
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Spinner /> : <Save />} Guardar credenciales
        </Button>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar las credenciales de Mailtrap?</AlertDialogTitle>
            <AlertDialogDescription>
              Se quitarán las credenciales guardadas en el panel. Se volverán a usar las del archivo
              .env (si existen).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={onDelete} disabled={remove.isPending}>
              Quitar del panel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  )
}

function DnsRecord({ title, record }: { title: string; record: MailtrapBimi['registro'] }) {
  const copy = async () => {
    const copied = await copyToClipboard(record.valor)
    toast.info(copied ? 'Valor copiado' : record.valor)
  }
  return (
    <div className={styles.dnsRecord}>
      <span className={styles.dnsTitle}>{title}</span>
      <dl className={styles.kvList}>
        <dt className={styles.kvTerm}>Tipo</dt>
        <dd>{record.tipo}</dd>
        <dt className={styles.kvTerm}>Nombre</dt>
        <dd className={styles.mono}>{record.nombre}</dd>
        <dt className={styles.kvTerm}>Valor</dt>
        <dd className={styles.dnsValue}>
          <code className={styles.code}>{record.valor}</code>
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={copy}
            aria-label="Copiar valor"
          >
            <Copy />
          </Button>
        </dd>
      </dl>
    </div>
  )
}

/** Registros DNS que hacen aparecer la foto de perfil (BIMI). Se crean en el proveedor del dominio. */
function BimiRecords({ bimi }: { bimi: MailtrapBimi }) {
  return (
    <Callout
      tone="info"
      icon={Globe}
      title="Para que se vea la foto, agrega en el DNS de tu dominio"
    >
      <DnsRecord title="Registro BIMI" record={bimi.registro} />
      {bimi.dmarc && (
        <DnsRecord
          title="DMARC (si aún no lo tienes, con p=quarantine o p=reject)"
          record={bimi.dmarc}
        />
      )}
      <p className={styles.dnsNote}>
        Gmail además exige un certificado VMC o CMC del logo; Yahoo y Apple Mail no. Puede tardar
        unos días en aparecer.
      </p>
      {bimi.avisos.map((aviso) => (
        <p key={aviso} className={styles.dnsWarning}>
          <TriangleAlert /> {aviso}
        </p>
      ))}
    </Callout>
  )
}

const TEST_DEFAULT_VALUES: MailtrapTestFormValues = { destino: '' }

function MailtrapTestForm({ response }: { response: MailtrapConfigResponse | undefined }) {
  const test = useTestMailtrap()
  const configured = Boolean(response?.estado?.configured)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MailtrapTestFormValues>({
    resolver: zodResolver(mailtrapTestFormSchema),
    defaultValues: TEST_DEFAULT_VALUES,
  })

  const onSubmit = ({ destino }: MailtrapTestFormValues) => test.mutate(destino)

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <h4 className={styles.testTitle}>
        <Send /> Enviar correo de prueba
      </h4>
      <FieldDescription>
        Usa las credenciales guardadas.{' '}
        {response?.estado?.sandbox ? 'En Sandbox el correo aparece en tu inbox de Mailtrap.' : ''}
      </FieldDescription>
      <div className={styles.testRow}>
        <Field data-invalid={!!errors.destino} className={styles.testInput}>
          <Input
            type="email"
            placeholder="tu-correo@ejemplo.com"
            aria-label="Correo de destino de la prueba"
            aria-invalid={!!errors.destino}
            {...register('destino')}
          />
          <FieldError errors={[errors.destino]} />
        </Field>
        <Button
          type="submit"
          variant="outline"
          disabled={test.isPending || !configured}
          title={configured ? undefined : 'Guarda primero las credenciales'}
        >
          {test.isPending ? <Spinner /> : <Send />} Probar
        </Button>
      </div>

      {test.isSuccess && (
        <div className={styles.result}>
          <Callout tone="success" icon={CircleCheck} title="Mailtrap aceptó el correo">
            {test.data.message}
          </Callout>
        </div>
      )}
      {test.isError && (
        <div className={styles.result}>
          <Callout tone="danger" icon={CircleAlert} title="No se pudo enviar">
            {getErrorMessage(test.error)}
          </Callout>
        </div>
      )}
      {test.isIdle && response?.config?.ultimo_mensaje_prueba && (
        <p className={styles.lastTest}>
          <Info /> Última prueba: {response.config.ultimo_mensaje_prueba}
        </p>
      )}
    </form>
  )
}
