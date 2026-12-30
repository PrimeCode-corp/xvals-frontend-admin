import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { toast } from 'sonner'

import {
  getErrorMessage,
  getErrorResponseData,
  getFieldErrors,
  getNestedFieldErrors,
} from '@/shared/api-client'

/** Las mismas etiquetas que ve quien opera en los formularios de alta y edición. */
const FIELD_LABELS: Record<string, string> = {
  nombres: 'Nombres',
  ap_paterno: 'Apellido paterno',
  ap_materno: 'Apellido materno',
  correo: 'Correo electrónico',
  telefono: 'Celular / WhatsApp',
  dni: 'DNI',
  pases_asignados: 'Pases extra',
  estado: 'Estado de confirmación',
  pases_confirmados: 'Pases confirmados',
  edad: 'Edad',
  notas_internas: 'Notas internas',
}

/** Claves de un mensaje general: no son campos. */
const GENERAL_KEYS = ['error', 'message', 'detail']

function errorsByField(error: unknown): Record<string, string> {
  const nested = getNestedFieldErrors(error)
  if (Object.keys(nested).length > 0) return nested
  const data = getErrorResponseData(error)
  const isGeneral =
    typeof data === 'object' && data !== null && GENERAL_KEYS.some((key) => key in data)
  return isGeneral ? {} : getFieldErrors(error)
}

/**
 * Muestra el error de guardar un invitado una sola vez: cada campo con su mensaje al lado, y un
 * toast solo con lo que no tiene dónde mostrarse (con su etiqueta, no con la clave de la API).
 * `visibleFields`: los campos que ahora mismo muestran su error; ninguno si se cerró el diálogo.
 */
export function showFormErrors<T extends FieldValues>(
  error: unknown,
  visibleFields: readonly Path<T>[],
  setError: UseFormSetError<T>,
) {
  const entries = Object.entries(errorsByField(error))
  if (entries.length === 0) {
    toast.error(getErrorMessage(error))
    return
  }
  const rest: string[] = []
  let shouldFocus = true
  for (const [field, message] of entries) {
    const name = visibleFields.find((visible) => visible === field)
    if (name) {
      // Lleva al primero: en un teléfono puede quedar fuera de la vista
      setError(name, { message }, { shouldFocus })
      shouldFocus = false
    } else {
      const label = FIELD_LABELS[field]
      rest.push(label ? `${label}: ${message}` : message)
    }
  }
  if (rest.length > 0) toast.error(rest.join('\n'))
}
