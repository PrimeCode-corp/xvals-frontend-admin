import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  eventTitle,
  formatEventDate,
  formatEventDateTime,
  quinceaneraFirstName,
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

describe('formatEventDateTime', () => {
  it('usa la hora escrita en el ISO (la del evento), en formato de 12 horas', () => {
    expect(formatEventDateTime('2026-12-20T18:00:00-05:00')).toBe(
      '20 de diciembre de 2026, 6:00 p. m.',
    )
    // Aunque el desfase sea de otra zona, no se convierte
    expect(formatEventDateTime('2027-01-01T00:05:00+09:00')).toBe('1 de enero de 2027, 12:05 a. m.')
    expect(formatEventDateTime('2026-12-20T12:30')).toBe('20 de diciembre de 2026, 12:30 p. m.')
  })

  it('devuelve null sin fecha o con una fecha no válida', () => {
    expect(formatEventDateTime(null)).toBeNull()
    expect(formatEventDateTime('2026-12-20')).toBeNull()
    expect(formatEventDateTime('2026-02-30T10:00:00-05:00')).toBeNull()
  })
})
