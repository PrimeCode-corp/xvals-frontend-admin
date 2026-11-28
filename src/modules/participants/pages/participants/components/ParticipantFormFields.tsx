import type { FieldErrors, UseFormRegister } from 'react-hook-form'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'

import type {
  CreateParticipantFormValues,
  EditParticipantFormValues,
} from '../../../types/participants.schemas'
import { participantsStyles as styles } from '../participants.styles'

/** Campos comunes a registrar y editar. */
type CommonValues = Pick<
  CreateParticipantFormValues & EditParticipantFormValues,
  'nombre_completo' | 'telefono' | 'correo' | 'pases_asignados'
>

interface ICommonFieldsProps {
  idPrefix: string
  register: UseFormRegister<CommonValues>
  errors: FieldErrors<CommonValues>
  phoneRequired: boolean
}

/** Nombre, celular, correo y pases asignados. */
export function ParticipantCommonFields({
  idPrefix,
  register,
  errors,
  phoneRequired,
}: ICommonFieldsProps) {
  return (
    <>
      <Field data-invalid={!!errors.nombre_completo} className={styles.span2}>
        <FieldLabel htmlFor={`${idPrefix}_nombre`}>Nombre completo *</FieldLabel>
        <Input
          id={`${idPrefix}_nombre`}
          placeholder="Ej. Kary Luisa Borbor"
          autoFocus
          aria-invalid={!!errors.nombre_completo}
          {...register('nombre_completo')}
        />
        <FieldError errors={[errors.nombre_completo]} />
      </Field>

      <Field data-invalid={!!errors.telefono}>
        <FieldLabel htmlFor={`${idPrefix}_tel`}>
          Celular / WhatsApp{phoneRequired ? ' *' : ''}
        </FieldLabel>
        <Input
          id={`${idPrefix}_tel`}
          placeholder="987654321"
          inputMode="tel"
          aria-invalid={!!errors.telefono}
          {...register('telefono')}
        />
        <FieldDescription>Se normaliza a formato E.164 (+51…)</FieldDescription>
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
        <FieldDescription>Necesario para enviar por correo</FieldDescription>
        <FieldError errors={[errors.correo]} />
      </Field>

      <Field data-invalid={!!errors.pases_asignados}>
        <FieldLabel htmlFor={`${idPrefix}_pases`}>Pases asignados *</FieldLabel>
        <Input
          id={`${idPrefix}_pases`}
          type="number"
          min={1}
          max={20}
          aria-invalid={!!errors.pases_asignados}
          {...register('pases_asignados', { valueAsNumber: true })}
        />
        <FieldDescription>Titular + acompañantes (1 a 20)</FieldDescription>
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
