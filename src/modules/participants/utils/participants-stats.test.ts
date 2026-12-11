import { describe, expect, it } from 'vitest'

import { TEST_PARTICIPANTS } from '@/test/msw/handlers'

import { filterParticipants, summarizeParticipants } from './participants-stats'

describe('summarizeParticipants', () => {
  it('cuenta estados, pases y envíos exitosos', () => {
    expect(summarizeParticipants(TEST_PARTICIPANTS)).toEqual({
      total: 3,
      counts: { todos: 3, confirmado: 1, pendiente: 1, rechazado: 1, cancelado: 0 },
      passCounts: { todos: 6, confirmado: 2, pendiente: 1, rechazado: 3, cancelado: 0 },
      totalPasses: 6,
      confirmedPasses: 2,
      sentWhatsApp: 1,
      sentEmail: 1,
    })
  })
})

describe('summarizeParticipants con cancelados', () => {
  it('los deja fuera de totales, pases y envíos, pero los cuenta en los filtros', () => {
    // Ana: confirmada con 2 pases y WhatsApp leído
    const [ana, ...rest] = TEST_PARTICIPANTS
    expect(summarizeParticipants([{ ...ana, estado: 'cancelado' }, ...rest])).toEqual({
      total: 2,
      counts: { todos: 3, confirmado: 0, pendiente: 1, rechazado: 1, cancelado: 1 },
      passCounts: { todos: 6, confirmado: 0, pendiente: 1, rechazado: 3, cancelado: 2 },
      totalPasses: 4,
      confirmedPasses: 0,
      sentWhatsApp: 0,
      sentEmail: 1,
    })
  })
})

describe('summarizeParticipants · pases por estado', () => {
  it('suma titular y pases extra de cada invitado, sin cambiar el conteo de invitados', () => {
    const [base] = TEST_PARTICIPANTS
    const guest = (id: number, estado: typeof base.estado, extra: number) => ({
      ...base,
      id,
      estado,
      pases_asignados: extra,
      pases_totales: extra + 1,
      // Los confirmados no influyen: cuentan los asignados
      pases_confirmados: estado === 'confirmado' ? 1 : 0,
    })
    const { counts, passCounts } = summarizeParticipants([
      guest(1, 'confirmado', 0),
      guest(2, 'confirmado', 3),
      guest(3, 'pendiente', 1),
      guest(4, 'rechazado', 2),
      guest(5, 'cancelado', 4),
    ])
    expect(passCounts).toEqual({
      todos: 15,
      confirmado: 5,
      pendiente: 2,
      rechazado: 3,
      cancelado: 5,
    })
    expect(counts).toEqual({ todos: 5, confirmado: 2, pendiente: 1, rechazado: 1, cancelado: 1 })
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
