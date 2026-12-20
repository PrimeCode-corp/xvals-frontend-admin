import { describe, expect, it } from 'vitest'

import type { Participant } from '@/modules/participants'
import { TEST_PARTICIPANTS, TEST_TABLES } from '@/test/msw/handlers'

import {
  assignCandidates,
  groupByTable,
  nextTableNumber,
  summarizeSeating,
  tableLabel,
  unseatedParticipants,
} from './seating-stats'

const [ANA, BRUNO, CARLA] = TEST_PARTICIPANTS
const MESA_1 = { id: 1, numero: 1, nombre: 'Familia' }
const MESA_2 = { id: 2, numero: 2, nombre: '' }

/** Ana (confirmada) y Carla (no asistirá) en la mesa 1; Bruno (pendiente), sin mesa. */
const SEATED: Participant[] = [
  { ...ANA, mesa: MESA_1 },
  { ...BRUNO, mesa: null },
  { ...CARLA, mesa: MESA_1 },
]

describe('groupByTable', () => {
  it('agrupa por mesa y ordena por nombre; quien no tiene mesa no entra', () => {
    const groups = groupByTable([{ ...CARLA, mesa: MESA_1 }, { ...ANA, mesa: MESA_1 }, BRUNO])

    expect([...groups.keys()]).toEqual([1])
    expect(groups.get(1)?.map((p) => p.nombre_visible)).toEqual(['Ana Torres', 'Carla Ruiz'])
  })
})

describe('unseatedParticipants', () => {
  it('solo quienes pueden asistir: sin los que dijeron que no ni los cancelados', () => {
    const cancelled: Participant = { ...ANA, id: 9, estado: 'cancelado', mesa: null }
    const declined: Participant = { ...CARLA, mesa: null }

    expect(unseatedParticipants([...SEATED, cancelled, declined]).map((p) => p.id)).toEqual([
      BRUNO.id,
    ])
  })
})

describe('summarizeSeating', () => {
  it('cuenta asientos e invitados, nunca pases extra', () => {
    const summary = summarizeSeating(TEST_TABLES, SEATED)

    // Ana (1 pase extra) y Carla (2) ocupan 2 asientos, no 5
    expect(summary).toMatchObject({
      tables: 2,
      seats: 13,
      seated: 2,
      free: 11,
      seatedConfirmed: 1,
      unseated: 1,
      unseatedConfirmed: 0,
    })
    expect(summary.notAttendingSeated.map((p) => p.id)).toEqual([CARLA.id])
  })
})

describe('nextTableNumber', () => {
  it('es uno más que el mayor, o 1 sin mesas', () => {
    expect(nextTableNumber([])).toBe(1)
    expect(nextTableNumber(TEST_TABLES)).toBe(3)
    expect(nextTableNumber([{ ...TEST_TABLES[0], numero: 26 }, TEST_TABLES[1]])).toBe(27)
  })
})

describe('assignCandidates', () => {
  const all: Participant[] = [
    ...SEATED,
    { ...ANA, id: 5, nombre_visible: 'Zoe Vega', mesa: MESA_2 },
  ]

  it('por defecto, solo los que no tienen mesa y pueden asistir', () => {
    const candidates = assignCandidates(all, 2, { search: '', includeSeated: false })

    expect(candidates.map((p) => p.id)).toEqual([BRUNO.id])
  })

  it('con los de otras mesas: confirmados primero, sin los de esta mesa ni los que no vienen', () => {
    const candidates = assignCandidates(all, 2, { search: '', includeSeated: true })

    expect(candidates.map((p) => p.nombre_visible)).toEqual(['Ana Torres', 'Bruno Díaz'])
  })

  it('busca por nombre sin distinguir mayúsculas', () => {
    expect(assignCandidates(all, 2, { search: ' BRU ', includeSeated: true })).toHaveLength(1)
    expect(assignCandidates(all, 2, { search: 'nadie', includeSeated: true })).toEqual([])
  })
})

describe('tableLabel', () => {
  it('agrega el nombre solo si lo tiene', () => {
    expect(tableLabel(MESA_1)).toBe('Mesa 1 · Familia')
    expect(tableLabel(MESA_2)).toBe('Mesa 2')
  })
})
