import { describe, expect, it } from 'vitest'

import { calculateAge } from './age'
import { mapBackendErrors } from './invitation-form'

describe('calculateAge', () => {
  const today = new Date('2026-11-27T12:00:00')

  it('cuenta los años cumplidos', () => {
    expect(calculateAge('2000-11-27', today)).toBe(26)
    expect(calculateAge('2000-11-28', today)).toBe(25)
  })

  it('devuelve null con fechas vacías, inválidas o futuras', () => {
    expect(calculateAge('', today)).toBeNull()
    expect(calculateAge('no-es-fecha', today)).toBeNull()
    expect(calculateAge('2030-01-01', today)).toBeNull()
  })
})

describe('mapBackendErrors', () => {
  it('convierte los errores del titular y de los acompañantes en rutas del formulario', () => {
    const data = {
      success: false,
      errores: {
        fecha_nacimiento: ['Fecha no válida.'],
        dni: ['El titular ya no envía DNI: se ignora.'],
        acompanantes: [{}, { dni: ['DNI de 8 dígitos.'] }],
        campo_desconocido: ['ignorado'],
      },
    }

    expect(mapBackendErrors(data)).toEqual([
      ['fecha_nacimiento', 'Fecha no válida.'],
      ['acompanantes.1.dni', 'DNI de 8 dígitos.'],
    ])
  })

  it('sin errores por campo devuelve una lista vacía', () => {
    expect(mapBackendErrors({ error: 'Algo falló' })).toEqual([])
    expect(mapBackendErrors(undefined)).toEqual([])
  })
})
