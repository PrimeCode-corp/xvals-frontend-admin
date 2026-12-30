import { describe, expect, it } from 'vitest'

import { getMassSendConfirmText } from './mass-send-confirm'

describe('getMassSendConfirmText', () => {
  it('con los valores por defecto va a todos los que aún no la recibieron', () => {
    expect(getMassSendConfirmText({ audience: 'todos', skipAlreadySent: true })).toBe(
      '¿Enviar la invitación por correo a todos los participantes con correo que aún no la recibieron?',
    )
  })

  it('indica pendientes y reenvío', () => {
    expect(getMassSendConfirmText({ audience: 'pendientes', skipAlreadySent: false })).toBe(
      '¿Enviar la invitación por correo solo a los pendientes (sin respuesta) entre los participantes con correo, incluso a quienes ya la recibieron?',
    )
  })
})
