import { describe, expect, it } from 'vitest'

import {
  isDeadlineInputPassed,
  isDeadlinePassed,
  timeZoneLabel,
  toDeadlineInputValue,
} from './response-deadline'

describe('toDeadlineInputValue', () => {
  it('toma la fecha y la hora tal como vienen escritas, sin convertir de zona', () => {
    expect(toDeadlineInputValue('2026-12-20T18:00:00-05:00')).toBe('2026-12-20T18:00')
  })

  it('queda vacío sin fecha o con un valor que no es ISO', () => {
    expect(toDeadlineInputValue(null)).toBe('')
    expect(toDeadlineInputValue('20/12/2026')).toBe('')
  })
})

describe('isDeadlinePassed', () => {
  const deadline = '2026-12-20T18:00:00-05:00'
  // 18:00 en Lima son las 23:00 UTC
  it('compara instantes con el desfase del backend', () => {
    expect(isDeadlinePassed(deadline, Date.parse('2026-12-20T22:59:00Z'))).toBe(false)
    expect(isDeadlinePassed(deadline, Date.parse('2026-12-20T23:00:00Z'))).toBe(true)
  })

  it('sin fecha no hay plazo que cerrar', () => {
    expect(isDeadlinePassed(null)).toBe(false)
    expect(isDeadlinePassed('no-es-fecha')).toBe(false)
  })
})

describe('isDeadlineInputPassed', () => {
  // 23:30 UTC = 18:30 en Lima = 00:30 del día siguiente en Madrid
  const now = new Date('2026-12-20T23:30:00Z')

  it('compara con la hora actual en la zona del evento', () => {
    expect(isDeadlineInputPassed('2026-12-20T18:00', 'America/Lima', now)).toBe(true)
    expect(isDeadlineInputPassed('2026-12-20T19:00', 'America/Lima', now)).toBe(false)
    expect(isDeadlineInputPassed('2026-12-20T19:00', 'Europe/Madrid', now)).toBe(true)
  })

  it('un campo vacío nunca está vencido', () => {
    expect(isDeadlineInputPassed('', 'America/Lima', now)).toBe(false)
  })
})

describe('timeZoneLabel', () => {
  it('nombra la ciudad de la zona del evento', () => {
    expect(timeZoneLabel('America/Lima')).toBe('hora de Lima')
    expect(timeZoneLabel('America/Argentina/Buenos_Aires')).toBe('hora de Buenos Aires')
    expect(timeZoneLabel(null)).toBe('hora del evento')
  })
})
