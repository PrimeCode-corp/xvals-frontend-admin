import type { ComponentProps, ReactNode } from 'react'
import type { FieldPath, UseFormReturn } from 'react-hook-form'

import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/shared/components/ui/native-select'
import { Textarea } from '@/shared/components/ui/textarea'

import type { EventFormValues } from '../../../types/events.schemas'

interface IEventFormFieldProps extends Omit<ComponentProps<'input'>, 'form' | 'name' | 'id'> {
  form: UseFormReturn<EventFormValues>
  name: FieldPath<EventFormValues>
  label: string
  description?: ReactNode
  /** Varias líneas. */
  multiline?: boolean
  /** Con opciones, es un selector. */
  options?: readonly { value: string; label: string }[]
  /** Campos que se vuelven a validar al cambiar este. */
  deps?: FieldPath<EventFormValues>[]
}

/** Un campo del formulario del quinceaños, con su ayuda y su error. */
export function EventFormField({
  form,
  name,
  label,
  description,
  multiline = false,
  options,
  deps,
  ...inputProps
}: IEventFormFieldProps) {
  const error = form.formState.errors[name]
  const id = `event-${name}`
  const control = {
    id,
    'aria-invalid': !!error,
    'aria-describedby': description ? `${id}-help` : undefined,
    ...form.register(name, { deps }),
  }

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {options ? (
        <NativeSelect {...control}>
          {options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      ) : multiline ? (
        <Textarea {...control} />
      ) : (
        <Input {...inputProps} {...control} />
      )}
      {description && <FieldDescription id={`${id}-help`}>{description}</FieldDescription>}
      <FieldError errors={[error]} />
    </Field>
  )
}
