import { describe, expect, it } from 'vitest'

import type { Participant } from '@/modules/participants'
import { TEST_PARTICIPANTS } from '@/test/msw/handlers'

import { countResends, getMassSendConfirmText, resendWarning } from './mass-send-confirm'

describe('getMassSendConfirmText', () => {
  it('omitiendo, va a todos los que aún no la recibieron', () => {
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

describe('countResends', () => {
  const guest = (changes: Partial<Participant>) =>
    ({
      ...TEST_PARTICIPANTS[0],
      estado: 'pendiente',
      ultimo_envio_correo: { estado: 'enviado' },
      ...changes,
    }) as Participant

  it('cuenta solo a quienes les volvería a llegar', () => {
    const list = [
      guest({}),
      guest({ estado: 'confirmado' }),
      guest({ ultimo_envio_correo: null }),
      guest({ ultimo_envio_correo: { estado: 'fallido' } }),
      guest({ invitacion_bloqueada: true }),
      guest({ estado: 'cancelado' }),
      // Con el enlace anulado, el backend lo omite
      guest({ activa: false }),
      guest({ correo: '' }),
      guest({ ultimo_envio_correo: { estado: 'en_cola', dudoso: true } }),
    ]
    expect(countResends(list, 'pendientes')).toEqual({ sent: 1, uncertain: 1 })
    expect(countResends(list, 'todos')).toEqual({ sent: 2, uncertain: 1 })
  })

  it('concuerda en singular y plural', () => {
    expect(resendWarning({ sent: 1, uncertain: 0 })).toBe(
      'A 1 invitado que ya la recibió le llegará otra vez.',
    )
    expect(resendWarning({ sent: 2, uncertain: 1 })).toBe(
      'A 2 invitados que ya la recibieron les llegará otra vez. De 1 invitado no sabemos si ya la tiene.',
    )
  })
})
