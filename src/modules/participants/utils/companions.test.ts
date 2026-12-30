import { describe, expect, it } from 'vitest'

import type { ICompanionRow } from '../types/companions.schemas'
import {
  buildCompanionsRequest,
  emptyRow,
  mergeRows,
  repeatedDnis,
  type SavedCompanion,
  toRows,
} from './companions'

const legacy: SavedCompanion = {
  id: 10,
  numero: 2,
  nombre_completo: 'Rosa Pérez Díaz',
  nombres: null,
  apellidos: null,
}
const split: SavedCompanion = {
  id: 11,
  numero: 3,
  nombre_completo: 'Luis Soto',
  nombres: 'Luis',
  apellidos: 'Soto',
  dni: '12345678',
  fecha_nacimiento: '2010-05-01',
}
const saved = [legacy, split]
const row = (changes: Partial<ICompanionRow>): ICompanionRow => ({ ...emptyRow(), ...changes })

describe('buildCompanionsRequest', () => {
  it('sin cambios, solo manda los id: los antiguos no se alteran', () => {
    const { payload, hasChanges } = buildCompanionsRequest(toRows(saved, 3), saved)
    expect(payload).toEqual([{ id: 10 }, { id: 11 }])
    expect(hasChanges).toBe(false)
  })

  it('al separar un nombre antiguo manda los dos campos', () => {
    const [first, second] = toRows(saved, 2)
    const { payload } = buildCompanionsRequest([{ ...first, nombres: 'Rosa' }, second], saved)
    expect(payload[0]).toEqual({ id: 10, nombres: 'Rosa', apellidos: '' })
  })

  it('manda vacío lo que se borró, omite los bloques vacíos y recuerda la fila de cada uno', () => {
    const [, second] = toRows(saved, 2)
    const rows = [emptyRow(), { ...second, dni: '' }, emptyRow(), row({ nombres: 'Eva' })]
    expect(buildCompanionsRequest(rows, saved)).toEqual({
      payload: [{ id: 11, dni: '' }, { nombres: 'Eva' }],
      rowIndexes: [1, 3],
      hasChanges: true,
    })
  })

  it('quitar a alguien es un cambio aunque no se toque nada más', () => {
    const [, second] = toRows(saved, 2)
    expect(buildCompanionsRequest([second], saved).hasChanges).toBe(true)
  })
})

describe('mergeRows', () => {
  it('conserva lo escrito y toma del servidor lo demás', () => {
    const [first, second] = toRows(saved, 2)
    const latest = [legacy, { ...split, nombres: 'Luis Alberto' }]
    const merged = mergeRows([first, { ...second, dni: '87654321' }], saved, latest, 3)
    expect(merged).toHaveLength(3)
    expect(merged[1]).toMatchObject({ companionId: 11, nombres: 'Luis Alberto', dni: '87654321' })
  })

  it('a quien ya no existe lo deja como nuevo solo si se había escrito algo', () => {
    const [first, second] = toRows(saved, 2)
    const merged = mergeRows([first, { ...second, dni: '87654321' }], saved, [], 2)
    expect(merged).toEqual([
      row({
        nombres: 'Luis',
        apellidos: 'Soto',
        dni: '87654321',
        fecha_nacimiento: '2010-05-01',
      }),
      emptyRow(),
    ])
  })

  it('un antiguo que ya no existe conserva su nombre aunque solo se corrigiera su DNI', () => {
    const [first] = toRows([legacy], 1)
    expect(mergeRows([{ ...first, dni: '87654321' }], [legacy], [], 1)).toEqual([
      row({ nombres: 'Rosa Pérez Díaz', dni: '87654321' }),
    ])
    expect(mergeRows([{ ...first, apellidos: 'Paz' }], [legacy], [], 1)).toEqual([
      row({ apellidos: 'Paz' }),
    ])
  })

  it('recupera al quitado que ya tiene un ingreso y añade a los de otra persona', () => {
    const [, second] = toRows(saved, 2)
    const added = { ...split, id: 12, numero: 4, nombres: 'Mía' }
    const latest = [{ ...legacy, ingreso_en: '2026-12-12T20:00:00Z' }, split, added]
    const merged = mergeRows([second], saved, latest, 3)
    expect(merged.map(({ companionId }) => companionId)).toEqual([11, 10, 12])
  })

  it('no devuelve a quien se quitó a propósito', () => {
    const [, second] = toRows(saved, 2)
    expect(mergeRows([second], saved, saved, 1).map((r) => r.companionId)).toEqual([11])
  })
})

describe('repeatedDnis', () => {
  it('compara también con el del titular', () => {
    const rows = [row({ dni: '11111111' }), row({ dni: '22222222' }), row({ dni: '22222222' })]
    expect(repeatedDnis(rows, '11111111')).toEqual(['11111111', '22222222'])
    expect(repeatedDnis([row({}), row({})], '')).toEqual([])
  })
})
