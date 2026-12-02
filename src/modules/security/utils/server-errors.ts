import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

import { getNestedFieldErrors, parseApiError } from '@/shared/api-client'

import { FEW_ATTEMPTS } from '../constants/security.constants'

const PASSWORD_FIELD = 'password_actual'

function attemptsSuffix(remaining: number | undefined): string {
  if (remaining === undefined || remaining > FEW_ATTEMPTS) return ''
  if (remaining === 0) return ' Un intento fallido más bloqueará este formulario por un rato.'
  return remaining === 1 ? ' Te queda 1 intento.' : ` Te quedan ${remaining} intentos.`
}

/**
 * Lleva los errores por campo de un 400 (`errores: { campo: [...] }`) al formulario. Al error de
 * `password_actual` le suma los intentos que quedan si son pocos. Devuelve si marcó algún campo.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  const fieldErrors = getNestedFieldErrors(error)
  const remaining = parseApiError(error)?.intentos_restantes
  let applied = false

  for (const field of fields) {
    const message = fieldErrors[field]
    if (!message) continue
    const suffix = field === PASSWORD_FIELD ? attemptsSuffix(remaining) : ''
    setError(field, { message: `${message}${suffix}` }, { shouldFocus: !applied })
    applied = true
  }
  return applied
}
