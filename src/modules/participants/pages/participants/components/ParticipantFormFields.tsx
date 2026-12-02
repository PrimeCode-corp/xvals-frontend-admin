import type { FormEvent } from 'react'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import type { IFieldConfig, ParticipantFieldsConfig } from '@/modules/settings'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

import {
  type CreateParticipantFormValues,
  type EditParticipantFormValues,
  MAX_EXTRA_PASSES,
} from '../../../types/participants.schemas'
import { toHostFields } from '../../../utils/host-fields'
import { participantsStyles as styles } from '../participants.styles'

/** Campos comunes a registrar y editar. */
type CommonValues = Pick<
  CreateParticipantFormValues & EditParticipantFormValues,
  'nombres' | 'ap_paterno' | 'ap_materno' | 'telefono' | 'correo' | 'dni' | 'pases_asignados'
>

/** Deja solo dígitos mientras se escribe (DNI). Se ejecuta antes del `onChange` de RHF. */
function keepDigits(event: FormEvent<HTMLInputElement>) {
  const input = event.currentTarget
  input.value = input.value.replace(/\D/g, '').slice(0, 8)
}

/** Pases extra: vacío equivale a 0 (el campo no es obligatorio). */
function toExtraPasses(value: unknown): number {
  return value === '' || value === null || value === undefined ? 0 : Number(value)
}

/** Etiqueta con asterisco si el campo es obligatorio. */
const label = (text: string, { required }: IFieldConfig) => (required ? `${text} *` : text)

interface ICommonFieldsProps {
  idPrefix: string
  register: UseFormRegister<CommonValues>
  errors: FieldErrors<CommonValues>
  /** Ajustes: solo se muestran los campos activos, con asterisco si son obligatorios. */
  fields: ParticipantFieldsConfig
  /**
   * Al editar: `datos_faltantes` del participante, tal como lo manda el backend (única fuente de
   * verdad de lo que falta). Sin esta prop, el formulario es de registro.
   */
  missing?: readonly string[]
  /** Registro externo: al registrar basta correo o celular; lo obligatorio que falte lo llena el invitado. */
  guestFormMode?: boolean
}

/** Aviso bajo un campo obligatorio que el participante aún no tiene. */
function MissingHint({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <FieldDescription className={styles.missingHint}>Falta este dato: complétalo</FieldDescription>
  )
}

/**
 * Nombres, apellidos, celular, correo, DNI y pases extra (lo comparten registrar y editar).
 *
 * - Registro interno: en su orden habitual; los obligatorios llevan asterisco.
 * - Registro externo: primero lo que debe llenar el anfitrión (celular, correo y pases extra) y
 *   después "Campos opcionales", que si quedan vacíos completa el invitado en su formulario.
 */
export function ParticipantCommonFields({
  idPrefix,
  register,
  errors,
  fields,
  missing,
  guestFormMode = false,
}: ICommonFieldsProps) {
  // Asteriscos según lo que se le exige al anfitrión (en externo, nada salvo correo o celular)
  const host = toHostFields(fields, guestFormMode)
  const isMissing = (field: string) => missing?.includes(field) ?? false
  // Sin asterisco en ninguno de los dos (externo, o ambos opcionales): se pide al menos uno
  const eitherContact = !host.correo.required && !host.telefono.required

  // El foco inicial va al primer campo del orden visual: nombres (interno) o contacto (externo)
  const firstContact = fields.telefono.active ? 'telefono' : 'correo'
  const autoFocusOn = guestFormMode ? firstContact : 'nombres'

  const nombres = (
    <Field data-invalid={!!errors.nombres} className={styles.span2}>
      <FieldLabel htmlFor={`${idPrefix}_nombres`}>{label('Nombres', host.nombres)}</FieldLabel>
      <Input
        id={`${idPrefix}_nombres`}
        placeholder="Ej. Kary Luisa"
        autoFocus={autoFocusOn === 'nombres'}
        aria-invalid={!!errors.nombres}
        {...register('nombres')}
      />
      <MissingHint show={isMissing('nombres')} />
      <FieldError errors={[errors.nombres]} />
    </Field>
  )

  const apPaterno = (
    <Field data-invalid={!!errors.ap_paterno}>
      <FieldLabel htmlFor={`${idPrefix}_paterno`}>
        {label('Apellido paterno', host.ap_paterno)}
      </FieldLabel>
      <Input
        id={`${idPrefix}_paterno`}
        placeholder={host.ap_paterno.required ? 'Ej. Borbor' : 'Opcional'}
        aria-invalid={!!errors.ap_paterno}
        {...register('ap_paterno')}
      />
      <MissingHint show={isMissing('ap_paterno')} />
      <FieldError errors={[errors.ap_paterno]} />
    </Field>
  )

  const apMaterno = fields.ap_materno.active && (
    <Field data-invalid={!!errors.ap_materno}>
      <FieldLabel htmlFor={`${idPrefix}_materno`}>
        {label('Apellido materno', host.ap_materno)}
      </FieldLabel>
      <Input
        id={`${idPrefix}_materno`}
        placeholder={host.ap_materno.required ? 'Ej. Torres' : 'Opcional'}
        aria-invalid={!!errors.ap_materno}
        {...register('ap_materno')}
      />
      <MissingHint show={isMissing('ap_materno')} />
      <FieldError errors={[errors.ap_materno]} />
    </Field>
  )

  const telefono = fields.telefono.active && (
    <Field data-invalid={!!errors.telefono}>
      <FieldLabel htmlFor={`${idPrefix}_tel`}>
        {label('Celular / WhatsApp', host.telefono)}
      </FieldLabel>
      <Input
        id={`${idPrefix}_tel`}
        placeholder="987654321"
        inputMode="tel"
        autoFocus={autoFocusOn === 'telefono'}
        aria-invalid={!!errors.telefono}
        {...register('telefono')}
      />
      <MissingHint show={isMissing('telefono')} />
      <FieldDescription>
        {eitherContact
          ? 'Ingresa al menos uno: correo o celular. Se normaliza a +51…'
          : 'Se normaliza a formato E.164 (+51…)'}
      </FieldDescription>
      <FieldError errors={[errors.telefono]} />
    </Field>
  )

  const correo = fields.correo.active && (
    <Field data-invalid={!!errors.correo}>
      <FieldLabel htmlFor={`${idPrefix}_correo`}>
        {label('Correo electrónico', host.correo)}
      </FieldLabel>
      <Input
        id={`${idPrefix}_correo`}
        type="email"
        placeholder="ejemplo@correo.com"
        autoFocus={autoFocusOn === 'correo'}
        aria-invalid={!!errors.correo}
        {...register('correo')}
      />
      <MissingHint show={isMissing('correo')} />
      <FieldDescription>
        {eitherContact
          ? 'Ingresa al menos uno: correo o celular'
          : 'Para la invitación y el código de verificación'}
      </FieldDescription>
      <FieldError errors={[errors.correo]} />
    </Field>
  )

  const dni = fields.dni.active && (
    <Field data-invalid={!!errors.dni}>
      <FieldLabel htmlFor={`${idPrefix}_dni`}>{label('DNI', host.dni)}</FieldLabel>
      <Input
        id={`${idPrefix}_dni`}
        inputMode="numeric"
        autoComplete="off"
        maxLength={8}
        placeholder="12345678"
        aria-invalid={!!errors.dni}
        onInput={keepDigits}
        {...register('dni')}
      />
      <MissingHint show={isMissing('dni')} />
      <FieldDescription>8 dígitos. El invitado ya no lo escribe al confirmar</FieldDescription>
      <FieldError errors={[errors.dni]} />
    </Field>
  )

  const pases = (
    <Field data-invalid={!!errors.pases_asignados}>
      <FieldLabel htmlFor={`${idPrefix}_pases`}>Pases extra</FieldLabel>
      <Input
        id={`${idPrefix}_pases`}
        type="number"
        min={0}
        max={MAX_EXTRA_PASSES}
        aria-invalid={!!errors.pases_asignados}
        {...register('pases_asignados', { setValueAs: toExtraPasses })}
      />
      <FieldDescription>
        El invitado ya tiene su pase; aquí van los adicionales (0 a {MAX_EXTRA_PASSES})
      </FieldDescription>
      <FieldError errors={[errors.pases_asignados]} />
    </Field>
  )

  if (!guestFormMode) {
    return (
      <>
        {nombres}
        {apPaterno}
        {apMaterno}
        {telefono}
        {correo}
        {dni}
        {pases}
      </>
    )
  }

  return (
    <>
      {telefono}
      {correo}
      {pases}
      <FieldSet className={styles.optionalSection}>
        <FieldLegend className={styles.optionalTitle}>Campos opcionales</FieldLegend>
        <FieldDescription>
          Si no los llenas, los completará el invitado en su formulario.
        </FieldDescription>
        <div className={styles.formGrid}>
          {nombres}
          {apPaterno}
          {apMaterno}
          {dni}
        </div>
      </FieldSet>
    </>
  )
}

interface INotesFieldProps {
  idPrefix: string
  register: UseFormRegister<Pick<CreateParticipantFormValues, 'notas_internas'>>
}

export function ParticipantNotesField({ idPrefix, register }: INotesFieldProps) {
  return (
    <Field className={styles.span2}>
      <FieldLabel htmlFor={`${idPrefix}_notas`}>Notas internas</FieldLabel>
      <Input
        id={`${idPrefix}_notas`}
        placeholder="Ej. Familia por parte de papá"
        {...register('notas_internas')}
      />
    </Field>
  )
}
