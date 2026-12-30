import { describe, expect, it } from 'vitest'

import { enrollmentConfirmationSchema, noticeResultSchema } from '../types/participants.schemas'
import { emailErrorMessage } from './email-errors'

describe('emailErrorMessage', () => {
  it.each([
    ['CONFIG_MISSING', /no está configurado/],
    ['INVALID_EMAIL', /no es válido/],
    ['NETWORK_ERROR', /No se pudo contactar/],
    ['429', /límite de envíos/],
    ['SIN_TIEMPO', /se agotó el tiempo/],
    ['EVENTO_ELIMINADO', /se eliminó/],
  ])('%s tiene su propio texto', (code, text) => {
    expect(emailErrorMessage(code)).toMatch(text)
  })

  it.each(['401', '500', 'ALGO_NUEVO', '', null, undefined])('%s usa el genérico', (code) => {
    expect(emailErrorMessage(code)).toMatch(/^El servicio de correo no pudo enviarlo/)
  })
})

describe('`code` en las respuestas', () => {
  it.each([{}, { code: null }, { code: 'SIN_TIEMPO' }, { code: 'ALGO_NUEVO' }])(
    'los avisos y la confirmación aceptan %o',
    (extra) => {
      const notice = {
        total_procesados: 1,
        enviados_exitosos: 0,
        fallidos: 1,
        omitidos_sin_contacto: 0,
        omitidos_sin_invitacion: 0,
        omitidos_cancelados: 0,
        detalles: [
          {
            invitado_id: 1,
            nombre: 'Ana Torres',
            canal: 'correo',
            resultado: { success: false, error: 'x', ...extra },
          },
        ],
      }
      expect(noticeResultSchema.safeParse(notice).success).toBe(true)

      const confirmation = { canal: 'correo', enviada: false, error: 'x', ...extra }
      expect(enrollmentConfirmationSchema.safeParse(confirmation).success).toBe(true)
    },
  )
})
