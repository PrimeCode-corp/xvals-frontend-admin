import { zodResolver } from '@hookform/resolvers/zod'
import { Info, Link2, Save, Settings, TriangleAlert } from 'lucide-react'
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
import { RadioGroup, RadioGroupItem } from '@/shared/components/ui/radio-group'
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
  RESPONSE_FIELDS,
  isToggleableField,
  PARTICIPANT_FIELD_NAMES,
  toFieldsSettingsFormValues,
} from '../../utils/participant-fields'
import { settingsStyles as styles } from './settings.styles'

const FIELD_LABELS: Record<ConfigurableField, { title: string; description: string }> = {
  nombres: { title: 'Nombres', description: 'Con él saludamos al invitado.' },
  ap_paterno: { title: 'Apellido paterno', description: 'Forma parte del nombre completo.' },
  ap_materno: { title: 'Apellido materno', description: 'Forma parte del nombre completo.' },
  dni: { title: 'DNI', description: 'Para identificar al invitado con su documento.' },
  correo: { title: 'Correo electrónico', description: 'Para enviarle la invitación por correo.' },
  telefono: {
    title: 'Celular / WhatsApp',
    description: 'Para enviarle la invitación por WhatsApp.',
  },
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

/** `modo_formulario`: false = registro interno, true = registro externo. */
const REGISTRATION_MODES = [
  {
    value: 'interno',
    title: 'Registro interno',
    description:
      'Tú registras los datos de cada invitado en el panel. El invitado solo confirma su asistencia.',
  },
  {
    value: 'externo',
    title: 'Registro externo',
    description:
      'Tú solo registras su correo o WhatsApp. El invitado completa sus datos en su formulario y confirma su asistencia.',
  },
] as const

/** Correo y celular: siempre activos y con la regla conjunta "al menos uno". */
const isContactField = (field: ConfigurableField) => field === 'correo' || field === 'telefono'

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
                y su enlace muestra que aún no está lista. Complétalos al editarlos, con la
                importación "Completar datos faltantes" o pídeselos con "Pedir datos faltantes".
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
            Elige qué datos se piden a los invitados y cuáles son obligatorios.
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
    formState: { isDirty },
  } = useForm<FieldsSettingsFormValues>({
    resolver: zodResolver(fieldsSettingsFormSchema),
    defaultValues: toFieldsSettingsFormValues(settings),
  })
  const values = useWatch({ control })
  const externalMode = values.modo_formulario ?? false

  const onSubmit = (payload: FieldsSettingsFormValues) =>
    update.mutate(payload, {
      onSuccess: (saved) => {
        reset(toFieldsSettingsFormValues(saved))
        toast.success('Ajustes guardados')
      },
    })

  const renderFieldRow = (field: ConfigurableField) => {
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
      <Controller
        control={control}
        name="modo_formulario"
        render={({ field: { value, onChange } }) => (
          <fieldset className={styles.modeSection}>
            <legend className={styles.sectionTitle}>¿Cómo registras a tus invitados?</legend>
            <RadioGroup
              aria-label="Modo de registro"
              className={styles.modeOptions}
              value={value ? 'externo' : 'interno'}
              onValueChange={(mode) => onChange(mode === 'externo')}
            >
              {REGISTRATION_MODES.map((mode) => (
                <label key={mode.value} className={styles.modeOption}>
                  <RadioGroupItem value={mode.value} aria-describedby={`modo_${mode.value}`} />
                  <span className={styles.fieldText}>
                    <span className={styles.fieldTitle}>{mode.title}</span>
                    <span id={`modo_${mode.value}`} className={styles.fieldDescription}>
                      {mode.description}
                    </span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </fieldset>
        )}
      />

      <div className={styles.fields}>
        <div className={cn(styles.fieldRow, styles.fieldsHead)} aria-hidden="true">
          <span>Dato</span>
          <span className={styles.switchCell}>Activo</span>
          <span className={styles.switchCell}>Obligatorio</span>
        </div>
        {CONFIGURABLE_FIELDS.filter((f) => !isContactField(f)).map(renderFieldRow)}
        {/* Correo y celular: se exigen en conjunto (cada invitado necesita al menos uno) */}
        <div className={styles.contactGroup} role="group" aria-labelledby="contacto_regla">
          <p id="contacto_regla" className={styles.contactNote}>
            <Link2 aria-hidden="true" />
            Cada invitado debe tener al menos uno: correo o celular. Marca Obligatorio solo si
            necesitas ese dato de todos.
          </p>
          {CONFIGURABLE_FIELDS.filter(isContactField).map(renderFieldRow)}
        </div>
      </div>

      <Alert className={styles.note}>
        <Info />
        <AlertDescription>
          <strong>Activo:</strong> el dato se pide y se muestra. Si lo desactivas, lo que ya estaba
          guardado se oculta, pero no se borra. <strong>Obligatorio:</strong> todos los invitados
          deben tenerlo.{' '}
          {externalMode
            ? 'Los llena el invitado en su formulario; tú solo registras su correo o WhatsApp.'
            : 'Los llenas tú al registrar.'}{' '}
          Si marcas un dato como obligatorio, los invitados que aún no lo tengan quedan con la
          invitación bloqueada hasta completarlo.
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
