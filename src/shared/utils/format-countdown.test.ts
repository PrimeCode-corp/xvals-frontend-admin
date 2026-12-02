import { describe, expect, it } from 'vitest'

import { formatCountdown } from './format-countdown'

describe('formatCountdown', () => {
  it('formatea minutos y segundos', () => {
    expect(formatCountdown(125)).toBe('2:05')
    expect(formatCountdown(59)).toBe('0:59')
  })

  it('redondea hacia arriba y no baja de cero', () => {
    expect(formatCountdown(0.2)).toBe('0:01')
    expect(formatCountdown(-3)).toBe('0:00')
  })
})
