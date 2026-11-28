import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import { getErrorMessage } from './get-error-message'
import { getFieldErrors } from './get-field-errors'

function axiosErrorWith(status: number, data: unknown) {
  const response = { status, data, headers: {}, config: { headers: new AxiosHeaders() } }
  return new AxiosError(
    'Request failed',
    'ERR_BAD_REQUEST',
    undefined,
    undefined,
    response as AxiosResponse,
  )
}

describe('getErrorMessage con errores de Django REST Framework', () => {
  it('usa `detail`', () => {
    expect(getErrorMessage(axiosErrorWith(403, { detail: 'Sin permiso.' }))).toBe('Sin permiso.')
  })

  it('resume los errores por campo', () => {
    const error = axiosErrorWith(400, { telefono: ['No válido.'], correo: 'Duplicado.' })
    expect(getErrorMessage(error)).toBe('telefono: No válido.\ncorreo: Duplicado.')
  })
})

describe('getFieldErrors', () => {
  it('devuelve el primer mensaje de cada campo', () => {
    const error = axiosErrorWith(400, { telefono: ['No válido.', 'Otro'], extra: 3 })
    expect(getFieldErrors(error)).toEqual({ telefono: 'No válido.' })
  })

  it('sin respuesta del servidor devuelve un objeto vacío', () => {
    expect(getFieldErrors(new Error('x'))).toEqual({})
  })
})
