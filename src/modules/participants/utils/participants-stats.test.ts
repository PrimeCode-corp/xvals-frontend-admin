import { describe, expect, it } from 'vitest'

import { TEST_PARTICIPANTS } from '@/test/msw/handlers'

import { filterParticipants, summarizeParticipants } from './participants-stats'

describe('summarizeParticipants', () => {
  it('cuenta estados, pases y envíos exitosos', () => {
    expect(summarizeParticipants(TEST_PARTICIPANTS)).toEqual({
      total: 3,
      counts: { todos: 3, confirmado: 1, pendiente: 1, rechazado: 1 },
      totalPasses: 6,
      confirmedPasses: 2,
      sentWhatsApp: 1,
      sentEmail: 1,
    })
  })
})

describe('filterParticipants', () => {
  it('filtra por estado', () => {
    const names = filterParticipants(TEST_PARTICIPANTS, 'pendiente', '').map(
      (p) => p.nombre_completo,
    )
    expect(names).toEqual(['Bruno Díaz'])
  })

  it('busca por nombre, teléfono o correo sin distinguir mayúsculas', () => {
    expect(filterParticipants(TEST_PARTICIPANTS, 'todos', 'ANA')).toHaveLength(1)
    expect(filterParticipants(TEST_PARTICIPANTS, 'todos', '912345')).toHaveLength(1)
    expect(filterParticipants(TEST_PARTICIPANTS, 'todos', 'carla@')).toHaveLength(1)
  })
})
