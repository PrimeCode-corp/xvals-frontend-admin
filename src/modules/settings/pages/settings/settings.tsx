import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, Info, Save, Settings, TriangleAlert } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { getFieldErrors } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { PageHeader } from '@/shared/components/page-header'
import { Alert, AlertDescription } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Spinner } from '@/shared/components/ui/spinner'
import { Switch } from '@/shared/components/ui/switch'

import { useAppSettings } from '../../hooks/useAppSettings'
import { useUpdateAppSettings } from '../../hooks/useUpdateAppSettings'
import {
  type AppSettings,
  type ConfigurableField,
  type FieldsSettingsFormValues,
  fieldsSettingsFormSchema,
} from '../../types/settings.schemas'
import {
  CONFIGURABLE_FIELDS,
  isToggleableField,
  PARTICIPANT_FIELD_NAMES,
  toFieldsSettingsFormValues,
} from '../../utils/participant-fields'
import { settingsStyles as styles } from './settings.styles'

const FIELD_LABELS: Record<ConfigurableField, { title: string; description: string }> = {
  dni: { title: 'DNI', description: 'Para validar a los invitados al 100% con su documento.' },
  ap_materno: { title: 'Apellido materno', description: 'Si falta, el invitado lo completa.' },
  correo: { title: 'Correo electrónico', description: 'Invitación y código de verificación.' },
  telefono: { title: 'Celular / WhatsApp', description: 'Invitación por WhatsApp.' },
}

interface ISettingsPageProps {
  /** Lista de participantes filtrada a los incompletos (la arma la capa app). */
  incompleteParticipantsHref?: string
}

/** "12 participantes tienen datos faltantes: 12 sin celular y 3 sin DNI." */
function missingDataSummary(faltantes: Record<string, number>): string | null {
  const total = faltantes.total ?? 0
  if (total === 0) return null
  const parts = CONFIGURABLE_FIELDS.filter((f) => (faltantes[f] ?? 0) > 0).map(
    (f) => `${faltantes[f]} sin ${PARTICIPANT_FIELD_NAMES[f]}`,
  )
  const detail =
    parts.length > 1 ? `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}` : parts[0]
  const who = total === 1 ? '1 participante tiene' : `${total} participantes tienen`
  return `${who} datos faltantes${detail ? `: ${detail}` : ''}.`
}

export function SettingsPage({ incompleteParticipantsHref }: ISettingsPageProps) {
  const { data: settings, isPending } = useAppSettings()
  // Se actualiza también al guardar (la respuesta del PATCH trae `faltantes`)
  const missingSummary = settings?.faltantes ? missingDataSummary(settings.faltantes) : null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Settings}
        title="Ajustes"
        description="Opciones generales del registro de participantes."
      />

      {missingSummary && (
        <div className={styles.card}>
          <Callout tone="warning" icon={TriangleAlert} title="Participantes con datos faltantes">
            <span className={styles.missingRow}>
              <span>
                {missingSummary} Siguen siendo válidos; complétalos al editarlos o con la
                importación "Completar datos faltantes".
              </span>
              {incompleteParticipantsHref && (
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={<Link to={incompleteParticipantsHref} />}
                >
                  Ver
                </Button>
              )}
            </span>
          </Callout>
        </div>
      )}

      <Card className={styles.card}>
        <CardHeader className={styles.cardHeader}>
          <CardTitle>Datos de los participantes</CardTitle>
          <CardDescription>
            Qué datos se piden al registrar o importar invitados y cuáles son obligatorios. Nombres
            y apellido paterno siempre lo son.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isPending || !settings ? (
            <p className={styles.loading}>
              <Spinner /> Cargando configuración…
            </p>
          ) : (
            <FieldsSettingsForm settings={settings} />
          )}
        </CardContent>
      </Card>
    </section>
  )
}

/** Se monta cuando la configuración ya cargó, con `defaultValues` completos. */
function FieldsSettingsForm({ settings }: { settings: AppSettings }) {
  const update = useUpdateAppSettings()

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FieldsSettingsFormValues>({
    resolver: zodResolver(fieldsSettingsFormSchema),
    defaultValues: toFieldsSettingsFormValues(settings),
  })
  const values = useWatch({ control })

  const onSubmit = (payload: FieldsSettingsFormValues) =>
    update.mutate(payload, {
      onSuccess: (saved) => {
        reset(toFieldsSettingsFormValues(saved))
        toast.success('Ajustes guardados')
      },
      onError: (error) => {
        // Regla de contacto del backend: `{ contacto: [msg] }`
        const message = getFieldErrors(error).contacto
        if (message) setError('correo_obligatorio', { message })
      },
    })

  const contactError = errors.correo_obligatorio?.message

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <div className={styles.fields}>
        <div className={styles.fieldsHead} aria-hidden="true">
          <span>Campo</span>
          <span className={styles.switchCell}>Activo</span>
          <span className={styles.switchCell}>Obligatorio</span>
        </div>
        {CONFIGURABLE_FIELDS.map((field) => {
          const label = FIELD_LABELS[field]
          // Correo y celular siempre están activos: solo se elige si son obligatorios
          const toggleable = isToggleableField(field)
          const active = toggleable ? (values[`${field}_activo`] ?? false) : true
          return (
            <div key={field} className={styles.fieldRow}>
              <div className={styles.fieldText}>
                <span className={styles.fieldTitle}>{label.title}</span>
                <span className={styles.fieldDescription}>{label.description}</span>
              </div>
              {toggleable ? (
                <Controller
                  control={control}
                  name={`${field}_activo`}
                  render={({ field: { value, onChange } }) => (
                    <span className={styles.switchCell}>
                      <Switch
                        aria-label={`${label.title}: activo`}
                        checked={value}
                        onCheckedChange={onChange}
                      />
                    </span>
                  )}
                />
              ) : (
                <span className={styles.alwaysActive}>Siempre</span>
              )}
              <Controller
                control={control}
                name={`${field}_obligatorio`}
                render={({ field: { value, onChange } }) => (
                  <span className={styles.switchCell}>
                    {/* Un campo inactivo nunca se exige: se conserva la preferencia, pero en gris */}
                    <Switch
                      aria-label={`${label.title}: obligatorio`}
                      checked={active && value}
                      disabled={!active}
                      onCheckedChange={onChange}
                    />
                  </span>
                )}
              />
            </div>
          )
        })}
      </div>

      {contactError && (
        <Alert variant="destructive" className={styles.error}>
          <CircleAlert />
          <AlertDescription>{contactError}</AlertDescription>
        </Alert>
      )}

      <Alert className={styles.note}>
        <Info />
        <AlertDescription>
          Al desactivar el DNI o el apellido materno, sus datos ya registrados se ocultan pero no se
          borran. Si lo vuelves a activar, aparecen de nuevo. El correo y el celular siempre se
          piden, y al menos uno debe ser obligatorio.
        </AlertDescription>
      </Alert>

      <div className={styles.actions}>
        <Button
          type="button"
          variant="outline"
          disabled={!isDirty || update.isPending}
          onClick={() => reset()}
        >
          Descartar
        </Button>
        <Button type="submit" disabled={!isDirty || update.isPending}>
          {update.isPending ? <Spinner /> : <Save />} Guardar cambios
        </Button>
      </div>
    </form>
  )
}
