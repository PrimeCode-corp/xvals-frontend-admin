import { describe, expect, it } from 'vitest'

import { parseMessage } from './format-message'

describe('parseMessage', () => {
  it('separa negrita, código y texto por línea', () => {
    expect(parseMessage('Hola **Ana**\nUsa `invitacion_quince`')).toEqual([
      [
        { type: 'text', value: 'Hola ' },
        { type: 'bold', value: 'Ana' },
      ],
      [
        { type: 'text', value: 'Usa ' },
        { type: 'code', value: 'invitacion_quince' },
      ],
    ])
  })

  it('deja como texto los marcadores sin contenido', () => {
    const segments = parseMessage('**** y ``')[0]
    expect(segments.every((s) => s.type === 'text')).toBe(true)
    expect(segments.map((s) => s.value).join('')).toBe('**** y ``')
  })
})
