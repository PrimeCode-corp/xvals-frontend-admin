import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  eventTitle,
  formatEventDate,
  quinceaneraFirstName,
  quinceaneraFullName,
  quinceaneraMention,
} from './event-info'

describe('quinceaneraFirstName', () => {
  it('toma la primera palabra del nombre completo', () => {
    expect(quinceaneraFirstName('Amanda Claribel')).toBe('Amanda')
  })

  it('deja igual un nombre de una sola palabra', () => {
    expect(quinceaneraFirstName('Amanda')).toBe('Amanda')
  })

  it('ignora los espacios de más', () => {
    expect(quinceaneraFirstName('   Amanda    Claribel  ')).toBe('Amanda')
  })

  it('queda vacío sin nombre', () => {
    expect(quinceaneraFirstName(null)).toBe('')
    expect(quinceaneraFirstName('   ')).toBe('')
  })
})

describe('eventTitle', () => {
  it('nombra el evento por la quinceañera, o en genérico sin nombre', () => {
    expect(eventTitle('Valentina')).toBe('XV de Valentina')
    expect(eventTitle(null)).toBe('XV años')
    expect(eventTitle('')).toBe('XV años')
  })
})

describe('sin nombre de la quinceañera', () => {
  // En blanco o el texto neutro del backend: nunca se corta en "la"
  it.each([null, undefined, '', '   ', 'la quinceañera', ' la quinceañera '])(
    '%j se trata como un evento sin nombre',
    (name) => {
      expect(quinceaneraFirstName(name)).toBe('')
      expect(eventTitle(quinceaneraFirstName(name))).toBe('XV años')
      expect(quinceaneraMention(name)).toBe('la quinceañera')
      expect(quinceaneraFullName(name)).toBe('la quinceañera')
    },
  )

  it('con nombre, usa el de pila o el completo', () => {
    expect(quinceaneraMention('Amanda Claribel')).toBe('la señorita Amanda')
    expect(quinceaneraFullName(' Amanda Claribel ')).toBe('Amanda Claribel')
  })
})

describe('formatEventDate', () => {
  // Zona de Perú (UTC-5): ahí `new Date('YYYY-MM-DD')` cae en el día anterior.
  beforeAll(() => {
    vi.stubEnv('TZ', 'America/Lima')
  })
  afterAll(() => {
    vi.unstubAllEnvs()
  })

  it('formatea la fecha como "21 de diciembre, 2026"', () => {
    expect(formatEventDate('2026-12-21')).toBe('21 de diciembre, 2026')
  })

  it('no corre el día en una zona al oeste de UTC', () => {
    // La trampa está activa: interpretada en UTC, sería el 31 de diciembre
    expect(new Date('2027-01-01').getDate()).toBe(31)
    expect(formatEventDate('2027-01-01')).toBe('1 de enero, 2027')
  })

  it('devuelve null sin fecha o con una fecha no válida', () => {
    expect(formatEventDate(null)).toBeNull()
    expect(formatEventDate('')).toBeNull()
    expect(formatEventDate('21/12/2026')).toBeNull()
    expect(formatEventDate('2026-02-30')).toBeNull()
  })
})
