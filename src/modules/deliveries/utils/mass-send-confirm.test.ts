import { describe, expect, it } from 'vitest'

import { getMassSendConfirmText } from './mass-send-confirm'

describe('getMassSendConfirmText', () => {
  it('con los valores por defecto va a todos los que aún no la recibieron', () => {
    expect(
      getMassSendConfirmText({ channel: 'whatsapp', audience: 'todos', skipAlreadySent: true }),
    ).toBe('¿Enviar la invitación por WhatsApp a todos los participantes que aún no la recibieron?')
  })

  it('indica pendientes y reenvío', () => {
    expect(
      getMassSendConfirmText({ channel: 'correo', audience: 'pendientes', skipAlreadySent: false }),
    ).toBe(
      '¿Enviar la invitación por Correo solo a los pendientes (sin respuesta) entre los participantes con correo, incluso a quienes ya la recibieron?',
    )
  })
})
