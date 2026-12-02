import type { FormEvent } from 'react'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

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
  /** Ajuste "Solicitar DNI": si es `false`, el campo no se muestra. */
  requireDni: boolean
}

/**
 * Nombres, apellidos, celular, correo, DNI y pases extra.
 * Obligatorios: nombres, apellido paterno, correo o celular (al menos uno) y el DNI (si se solicita).
 */
export function ParticipantCommonFields({
  idPrefix,
  register,
  errors,
  requireDni,
}: ICommonFieldsProps) {
  return (
    <>
      <Field data-invalid={!!errors.nombres} className={styles.span2}>
        <FieldLabel htmlFor={`${idPrefix}_nombres`}>Nombres *</FieldLabel>
        <Input
          id={`${idPrefix}_nombres`}
          placeholder="Ej. Kary Luisa"
          autoFocus
          aria-invalid={!!errors.nombres}
          {...register('nombres')}
        />
        <FieldError errors={[errors.nombres]} />
      </Field>

      <Field data-invalid={!!errors.ap_paterno}>
        <FieldLabel htmlFor={`${idPrefix}_paterno`}>Apellido paterno *</FieldLabel>
        <Input
          id={`${idPrefix}_paterno`}
          placeholder="Ej. Borbor"
          aria-invalid={!!errors.ap_paterno}
          {...register('ap_paterno')}
        />
        <FieldError errors={[errors.ap_paterno]} />
      </Field>

      <Field data-invalid={!!errors.ap_materno}>
        <FieldLabel htmlFor={`${idPrefix}_materno`}>Apellido materno</FieldLabel>
        <Input
          id={`${idPrefix}_materno`}
          placeholder="Opcional"
          aria-invalid={!!errors.ap_materno}
          {...register('ap_materno')}
        />
        <FieldDescription>Si falta, el invitado lo completa al confirmar</FieldDescription>
        <FieldError errors={[errors.ap_materno]} />
      </Field>

      <Field data-invalid={!!errors.telefono}>
        <FieldLabel htmlFor={`${idPrefix}_tel`}>Celular / WhatsApp</FieldLabel>
        <Input
          id={`${idPrefix}_tel`}
          placeholder="987654321"
          inputMode="tel"
          aria-invalid={!!errors.telefono}
          {...register('telefono')}
        />
        <FieldDescription>
          Ingresa al menos uno: correo o celular. Se normaliza a +51…
        </FieldDescription>
        <FieldError errors={[errors.telefono]} />
      </Field>

      <Field data-invalid={!!errors.correo}>
        <FieldLabel htmlFor={`${idPrefix}_correo`}>Correo electrónico</FieldLabel>
        <Input
          id={`${idPrefix}_correo`}
          type="email"
          placeholder="ejemplo@correo.com"
          aria-invalid={!!errors.correo}
          {...register('correo')}
        />
        <FieldDescription>Ingresa al menos uno: correo o celular</FieldDescription>
        <FieldError errors={[errors.correo]} />
      </Field>

      {requireDni && (
        <Field data-invalid={!!errors.dni}>
          <FieldLabel htmlFor={`${idPrefix}_dni`}>DNI *</FieldLabel>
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
          <FieldDescription>8 dígitos. El invitado ya no lo escribe al confirmar</FieldDescription>
          <FieldError errors={[errors.dni]} />
        </Field>
      )}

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
