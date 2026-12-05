import type { FormEvent, ReactNode } from 'react'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import type { ParticipantFieldsConfig } from '@/modules/settings'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'

import {
  type CreateParticipantFormValues,
  type EditParticipantFormValues,
  MAX_EXTRA_PASSES,
} from '../../../types/participants.schemas'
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

interface ICommonFieldsProps {
  idPrefix: string
  register: UseFormRegister<CommonValues>
  errors: FieldErrors<CommonValues>
  /** Ajustes: solo se muestran los campos activos. Ninguno lleva asterisco en el panel. */
  fields: ParticipantFieldsConfig
  /**
   * Al editar: `datos_faltantes` del participante, tal como lo manda el backend (única fuente de
   * verdad de lo que falta). Sin esta prop, el formulario es de registro.
   */
  missing?: readonly string[]
}

/** Aviso bajo un campo que el backend reporta en `datos_faltantes`. */
function MissingHint({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <FieldDescription className={styles.missingHint}>Falta este dato: complétalo</FieldDescription>
  )
}

/**
 * Nombres, apellidos, celular, correo, DNI y pases extra (lo comparten registrar y editar), en dos
 * bloques. En el panel solo se exige el correo o el celular (al menos uno); "Obligatorio" en
 * Ajustes rige el formulario del invitado, así que aquí no hay asteriscos.
 *
 * 1. Lo que registra el anfitrión: celular, correo y pases extra.
 * 2. "Campos del formulario público": los demás datos activos (nombres, apellidos, DNI), que si
 *    quedan vacíos completará el invitado.
 *
 * Distribución (2 columnas desde `sm`, 1 en móvil), sin campos sueltos en media fila:
 *
 * - Celular | Correo, con una sola ayuda debajo de los dos. Si solo hubiera uno, ocupa la fila.
 * - Pases extra: fila completa.
 * - Con apellido materno: Nombres en fila completa y Paterno | Materno. Sin él: Nombres | Paterno.
 * - DNI (si está activo): fila completa.
 */
export function ParticipantCommonFields({
  idPrefix,
  register,
  errors,
  fields,
  missing,
}: ICommonFieldsProps) {
  const isMissing = (field: string) => missing?.includes(field) ?? false
  const hasPhone = fields.telefono.active
  const hasEmail = fields.correo.active
  // Un solo dato de contacto activo ocupa la fila completa
  const contactSpan = cn(!(hasPhone && hasEmail) && styles.span2)

  const nombres = (
    <Field data-invalid={!!errors.nombres} className={cn(fields.ap_materno.active && styles.span2)}>
      <FieldLabel htmlFor={`${idPrefix}_nombres`}>Nombres</FieldLabel>
      <Input
        id={`${idPrefix}_nombres`}
        placeholder="Ej. Kary Luisa"
        aria-invalid={!!errors.nombres}
        {...register('nombres')}
      />
      <MissingHint show={isMissing('nombres')} />
      <FieldError errors={[errors.nombres]} />
    </Field>
  )

  const apPaterno = (
    <Field data-invalid={!!errors.ap_paterno}>
      <FieldLabel htmlFor={`${idPrefix}_paterno`}>Apellido paterno</FieldLabel>
      <Input
        id={`${idPrefix}_paterno`}
        placeholder="Ej. Borbor"
        aria-invalid={!!errors.ap_paterno}
        {...register('ap_paterno')}
      />
      <MissingHint show={isMissing('ap_paterno')} />
      <FieldError errors={[errors.ap_paterno]} />
    </Field>
  )

  const apMaterno = fields.ap_materno.active && (
    <Field data-invalid={!!errors.ap_materno}>
      <FieldLabel htmlFor={`${idPrefix}_materno`}>Apellido materno</FieldLabel>
      <Input
        id={`${idPrefix}_materno`}
        placeholder="Ej. Torres"
        aria-invalid={!!errors.ap_materno}
        {...register('ap_materno')}
      />
      <MissingHint show={isMissing('ap_materno')} />
      <FieldError errors={[errors.ap_materno]} />
    </Field>
  )

  const telefono = fields.telefono.active && (
    <Field data-invalid={!!errors.telefono} className={contactSpan}>
      <FieldLabel htmlFor={`${idPrefix}_tel`}>Celular / WhatsApp</FieldLabel>
      <Input
        id={`${idPrefix}_tel`}
        placeholder="987654321"
        inputMode="tel"
        autoFocus
        aria-invalid={!!errors.telefono}
        {...register('telefono')}
      />
      <MissingHint show={isMissing('telefono')} />
      <FieldError errors={[errors.telefono]} />
    </Field>
  )

  const correo = fields.correo.active && (
    <Field data-invalid={!!errors.correo} className={contactSpan}>
      <FieldLabel htmlFor={`${idPrefix}_correo`}>Correo electrónico</FieldLabel>
      <Input
        id={`${idPrefix}_correo`}
        type="email"
        placeholder="ejemplo@correo.com"
        aria-invalid={!!errors.correo}
        {...register('correo')}
      />
      <MissingHint show={isMissing('correo')} />
      <FieldError errors={[errors.correo]} />
    </Field>
  )

  const dni = fields.dni.active && (
    <Field data-invalid={!!errors.dni} className={styles.span2}>
      <FieldLabel htmlFor={`${idPrefix}_dni`}>DNI</FieldLabel>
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
      <FieldError errors={[errors.dni]} />
    </Field>
  )

  const pases = (
    <Field data-invalid={!!errors.pases_asignados} className={styles.span2}>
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

  return (
    <>
      {(hasPhone || hasEmail) && (
        <div className={styles.contactGroup}>
          <div className={styles.formGrid}>
            {telefono}
            {correo}
          </div>
          <FieldDescription>
            {hasPhone && hasEmail
              ? 'Ingresa al menos uno: correo o celular. '
              : 'Es el dato de contacto del invitado. '}
            {hasPhone && 'El celular se normaliza a +51…'}
          </FieldDescription>
        </div>
      )}
      {pases}
      {/* Nombres y apellido paterno siempre están: la sección nunca queda vacía */}
      <FieldSet className={styles.publicSection}>
        <FieldLegend className={styles.publicTitle}>Campos del formulario público</FieldLegend>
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

/** Bloque final del formulario (estado, pases confirmados, notas), separado del formulario público. */
export function ParticipantFormSection({ children }: { children: ReactNode }) {
  return <div className={styles.formSection}>{children}</div>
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
