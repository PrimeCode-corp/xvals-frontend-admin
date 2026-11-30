import { describe, expect, it } from 'vitest'

import { parseEnv } from './env'

describe('parseEnv', () => {
  it('acepta una URL http(s) válida', () => {
    expect(parseEnv({ VITE_API_URL: 'https://api.example.com' })).toEqual({
      VITE_API_URL: 'https://api.example.com',
      VITE_AUTH_MOCK: false,
      VITE_INVITACION_URL: 'https://www.xvals.net',
    })
  })

  it('usa el dominio de la invitación indicado', () => {
    const result = parseEnv({
      VITE_API_URL: '/api',
      VITE_INVITACION_URL: 'https://otro.example.com',
    })
    expect(result.VITE_INVITACION_URL).toBe('https://otro.example.com')
  })

  it('acepta una ruta del mismo origen (proxy de Vite)', () => {
    expect(parseEnv({ VITE_API_URL: '/api' }).VITE_API_URL).toBe('/api')
  })

  it('VITE_AUTH_MOCK acepta "true"/"false" y rechaza otros valores', () => {
    const url = 'https://api.example.com'
    expect(parseEnv({ VITE_API_URL: url, VITE_AUTH_MOCK: 'true' }).VITE_AUTH_MOCK).toBe(true)
    expect(parseEnv({ VITE_API_URL: url, VITE_AUTH_MOCK: 'false' }).VITE_AUTH_MOCK).toBe(false)
    expect(() => parseEnv({ VITE_API_URL: url, VITE_AUTH_MOCK: 'quizá' })).toThrow(
      /VITE_AUTH_MOCK: debe ser "true" o "false"/,
    )
  })

  it('falla con una URL inválida e indica qué variable falla', () => {
    expect(() => parseEnv({ VITE_API_URL: 'no-es-una-url' })).toThrow(
      /VITE_API_URL: debe ser una URL http\(s\) válida/,
    )
  })

  it('falla con un protocolo que no es http(s)', () => {
    expect(() => parseEnv({ VITE_API_URL: 'ftp://example.com' })).toThrow(/VITE_API_URL/)
  })

  it('falla si la variable falta o está vacía', () => {
    expect(() => parseEnv({})).toThrow(/VITE_API_URL: falta/)
    expect(() => parseEnv({ VITE_API_URL: '' })).toThrow(/VITE_API_URL: falta/)
  })
})
