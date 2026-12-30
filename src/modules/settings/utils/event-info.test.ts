import { describe, expect, it } from 'vitest'

import { formatEventDateTime } from './event-info'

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
