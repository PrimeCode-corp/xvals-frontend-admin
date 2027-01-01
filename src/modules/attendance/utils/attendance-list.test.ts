import { describe, expect, it } from 'vitest'

import { TEST_ATTENDANCE } from '@/test/msw/handlers'

import { attendanceGuestSchema } from '../types/attendance.schemas'
import {
  attendanceCounts,
  companionsText,
  filterAttendance,
  hasEntered,
  isAwaited,
  tableText,
} from './attendance-list'

/** Ana y Bruno por llegar, Carla ya ingresó, Dora pendiente y Elías cancelado. */
const GUESTS = TEST_ATTENDANCE.map((row) => attendanceGuestSchema.parse(row))
const [ANA, , CARLA, DORA] = GUESTS
const names = (list: typeof GUESTS) => list.map((g) => g.nombre_visible)

describe('attendanceGuestSchema', () => {
  it('a quien no tiene nombre lo identifica por su celular', () => {
    const nameless = attendanceGuestSchema.parse({ ...TEST_ATTENDANCE[0], nombre_completo: ' ' })

    expect(nameless.nombre_visible).toBe('Sin nombre · +51900000001')
  })
})

describe('hasEntered / isAwaited', () => {
  it('se espera solo al confirmado que aún no ingresa', () => {
    expect([hasEntered(ANA), isAwaited(ANA)]).toEqual([false, true])
    expect([hasEntered(CARLA), isAwaited(CARLA)]).toEqual([true, false])
    // No confirmó: ni ingresó ni se le espera
    expect([hasEntered(DORA), isAwaited(DORA)]).toEqual([false, false])
  })
})

describe('attendanceCounts', () => {
  it('cuenta invitados por filtro', () => {
    expect(attendanceCounts(GUESTS)).toEqual({ todos: 5, por_llegar: 2, ingresaron: 1 })
  })
})

describe('filterAttendance', () => {
  it('filtra por ingreso conservando el orden', () => {
    expect(names(filterAttendance(GUESTS, 'por_llegar', ''))).toEqual(['Ana Torres', 'Bruno Díaz'])
    expect(names(filterAttendance(GUESTS, 'ingresaron', ''))).toEqual(['Carla Ruiz'])
    expect(filterAttendance(GUESTS, 'todos', '')).toHaveLength(5)
  })

  it('busca sin tildes ni mayúsculas y por palabras sueltas', () => {
    expect(names(filterAttendance(GUESTS, 'todos', 'DIAZ'))).toEqual(['Bruno Díaz'])
    expect(names(filterAttendance(GUESTS, 'todos', ' elias  lu '))).toEqual(['Elías Luna'])
    expect(names(filterAttendance(GUESTS, 'todos', 'torres ana'))).toEqual(['Ana Torres'])
    expect(filterAttendance(GUESTS, 'todos', 'nadie')).toEqual([])
  })

  it('busca por celular con al menos 3 dígitos', () => {
    expect(names(filterAttendance(GUESTS, 'todos', '900 000 003'))).toEqual(['Carla Ruiz'])
    expect(filterAttendance(GUESTS, 'todos', '51')).toEqual([])
  })

  it('busca por la referencia, sola o con la del quinceaños abierto', () => {
    const search = (text: string) => names(filterAttendance(GUESTS, 'todos', text, 'KX7M'))
    expect(search('9wpd')).toEqual(['Carla Ruiz'])
    expect(search('KX7M-9WPD')).toEqual(['Carla Ruiz'])
    expect(search('B9TR-9WPD')).toEqual([])
    // Sigue dentro del filtro
    expect(filterAttendance(GUESTS, 'por_llegar', '9WPD', 'KX7M')).toEqual([])
  })

  it('combina el filtro con la búsqueda', () => {
    expect(filterAttendance(GUESTS, 'por_llegar', 'carla')).toEqual([])
    expect(names(filterAttendance(GUESTS, 'ingresaron', 'carla'))).toEqual(['Carla Ruiz'])
  })
})

describe('tableText', () => {
  it('muestra la mesa con su nombre, o que no tiene', () => {
    expect(tableText(ANA)).toBe('Mesa 7 · Familia')
    expect(tableText(CARLA)).toBe('Mesa 2')
    expect(tableText(DORA)).toBe('Sin mesa')
  })
})

describe('companionsText', () => {
  it('dice con cuántos acompañantes ingresa', () => {
    expect(companionsText(0)).toBe('solo')
    expect(companionsText(1)).toBe('con 1 acompañante')
    expect(companionsText(3)).toBe('con 3 acompañantes')
  })
})
