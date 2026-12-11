import { zodResolver } from '@hookform/resolvers/zod'
import { Info, Save, Settings, TriangleAlert } from 'lucide-react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Link } from 'react-router'
import { toast } from 'sonner'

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
import { cn } from '@/shared/utils/cn'

import { useAppSettings } from '../../hooks/useAppSettings'
import { useUpdateAppSettings } from '../../hooks/useUpdateAppSettings'
import {
  type AppSettings,
  type ConfigurableField,
  type ResponseField,
  type FieldsSettingsFormValues,
  fieldsSettingsFormSchema,
} from '../../types/settings.schemas'
import {
  CONFIGURABLE_FIELDS,
  isAlwaysRequiredField,
  isContactField,
  RESPONSE_FIELDS,
  isToggleableField,
  PARTICIPANT_FIELD_NAMES,
  toFieldsSettingsFormValues,
} from '../../utils/participant-fields'
import { ResponseDeadlineCard } from './components/ResponseDeadlineCard'
import { settingsStyles as styles } from './settings.styles'

/** Correo y celular no se configuran: los registra el anfitrión y el invitado no los llena. */
type SettingsField = Exclude<ConfigurableField, 'correo' | 'telefono'>

const SETTINGS_FIELDS = CONFIGURABLE_FIELDS.filter(
  (field): field is SettingsField => !isContactField(field),
)

const FIELD_LABELS: Record<SettingsField, { title: string; description: string }> = {
  nombres: { title: 'Nombres', description: 'Con él saludamos al invitado.' },
  ap_paterno: { title: 'Apellido paterno', description: 'Forma parte del nombre completo.' },
  ap_materno: { title: 'Apellido materno', description: 'Forma parte del nombre completo.' },
  dni: { title: 'DNI', description: 'Para identificar al invitado con su documento.' },
}

const RESPONSE_LABELS: Record<ResponseField, { title: string; description: string }> = {
  alergias: {
    title: 'Alergias',
    description: 'Alergias o restricciones alimentarias, para el catering.',
  },
  mensaje: {
    title: 'Palabras para la quinceañera',
    description: 'Un mensaje del invitado para la quinceañera.',
  },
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
                {missingSummary} Mientras les falten, su invitación está bloqueada: no se les envía
                y su enlace muestra que aún no está lista. Complétalos al editarlos o pídeselos con
                "Pedir datos faltantes".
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
            Elige qué datos se piden a los invitados y cuáles necesitan para confirmar su
            asistencia.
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

      {settings && <ResponseDeadlineCard settings={settings} />}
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
    formState: { isDirty },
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
    })

  const renderFieldRow = (field: SettingsField) => {
    const label = FIELD_LABELS[field]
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
        {isAlwaysRequiredField(field) ? (
          <span className={styles.alwaysActive}>Siempre</span>
        ) : (
          <Controller
            control={control}
            name={`${field}_obligatorio`}
            render={({ field: { value, onChange } }) => (
              <span className={styles.switchCell}>
                {/* Un dato desactivado no se pide: en gris (se conserva lo marcado) */}
                <Switch
                  aria-label={`${label.title}: obligatorio`}
                  checked={active && value}
                  disabled={!active}
                  onCheckedChange={onChange}
                />
              </span>
            )}
          />
        )}
      </div>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <div className={styles.fields}>
        <div className={cn(styles.fieldRow, styles.fieldsHead)} aria-hidden="true">
          <span>Dato</span>
          <span className={styles.switchCell}>Activo</span>
          <span className={styles.switchCell}>Obligatorio</span>
        </div>
        {SETTINGS_FIELDS.map(renderFieldRow)}
      </div>

      <Alert className={styles.note}>
        <Info />
        <AlertDescription>
          <strong>Activo:</strong> el dato existe y se pide; si lo desactivas, lo guardado se
          oculta, pero no se borra. <strong>Obligatorio:</strong> el invitado no puede confirmar su
          asistencia sin él. En el panel solo necesitas su correo o celular (al menos uno): los
          registras tú y no se le piden al invitado. Los demás datos que dejes vacíos se los
          pediremos en su formulario. Si marcas un dato como obligatorio, quienes ya confirmaron sin
          él quedan con la invitación bloqueada hasta completarlo.
        </AlertDescription>
      </Alert>

      {/* Las responde el invitado al confirmar: no se registran ni cuentan como datos faltantes */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Preguntas del formulario de confirmación</h3>
        <p className={styles.fieldDescription}>
          Las responde el invitado cuando confirma su asistencia.
        </p>
      </div>
      <div className={styles.fields}>
        <div className={cn(styles.fieldRow, styles.fieldsHead)} aria-hidden="true">
          <span>Pregunta</span>
          <span className={styles.switchCell}>Activo</span>
          <span className={styles.switchCell}>Obligatorio</span>
        </div>
        {/* La edad no se configura: el formulario siempre la pide (en número) y la exige */}
        <div className={styles.fieldRow}>
          <div className={styles.fieldText}>
            <span className={styles.fieldTitle}>Edad</span>
            <span className={styles.fieldDescription}>
              El invitado escribe su edad al confirmar.
            </span>
          </div>
          <span className={styles.alwaysActive}>Siempre</span>
          <span className={styles.alwaysActive}>Siempre</span>
        </div>
        {RESPONSE_FIELDS.map((field) => {
          const label = RESPONSE_LABELS[field]
          const active = values[`${field}_activo`] ?? false
          return (
            <div key={field} className={styles.fieldRow}>
              <div className={styles.fieldText}>
                <span className={styles.fieldTitle}>{label.title}</span>
                <span className={styles.fieldDescription}>{label.description}</span>
              </div>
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
              <Controller
                control={control}
                name={`${field}_obligatorio`}
                render={({ field: { value, onChange } }) => (
                  <span className={styles.switchCell}>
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
      <Alert className={styles.note}>
        <Info />
        <AlertDescription>
          <strong>Activo:</strong> el formulario hace la pregunta. <strong>Obligatorio:</strong> el
          invitado no puede confirmar su asistencia sin responderla.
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
