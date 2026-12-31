import { describe, expect, it } from 'vitest'

import { TEST_EVENT, withPermissions } from '@/test/msw/handlers'

import { toEventFormValues } from '../utils/event-form'
import { eventSchema, getEventFormSchema } from './events.schemas'

const base = { ...toEventFormValues(null), nombre_quinceanera: 'Lucía' }
const eventFormSchema = getEventFormSchema(base)
const MAPS_PREFIX = 'https://maps.app.goo.gl/'

describe('getEventFormSchema', () => {
  it('acepta vacío todo lo que no es el nombre', () => {
    expect(eventFormSchema.safeParse(base).success).toBe(true)
  })

  it.each([
    ['nombre_quinceanera', 150, ''],
    ['lugar_nombre', 150, ''],
    ['lugar_direccion', 255, ''],
    ['lugar_maps_url', 500, MAPS_PREFIX],
    ['codigo_vestimenta', 150, ''],
    ['nombre_completo_quinceanera', 150, ''],
    ['padres', 500, ''],
    ['padrinos', 500, ''],
    ['lugar_referencia', 255, ''],
    ['lugar_referencia_maps_url', 500, MAPS_PREFIX],
    ['regalo_texto', 1000, ''],
  ] as const)('%s admite hasta %i caracteres', (field, max, prefix) => {
    const parse = (length: number) =>
      eventFormSchema.safeParse({ ...base, [field]: prefix.padEnd(length, 'a') })

    expect(parse(max).success).toBe(true)
    expect(parse(max + 1).error?.issues).toMatchObject([
      { path: [field], message: `Usa como máximo ${max} caracteres` },
    ])
  })

  it('cuenta un emoji como un carácter, igual que el backend', () => {
    const parse = (length: number) =>
      eventFormSchema.safeParse({ ...base, regalo_texto: '🎁'.repeat(length) }).success

    expect(parse(1000)).toBe(true)
    expect(parse(1001)).toBe(false)
  })

  it.each([
    ['', true],
    ['987654321', true],
    [' +51 987-654 321 ', true],
    ['51987654321', true],
    ['887654321', false],
    ['98765432', false],
    ['+1 987654321', false],
    ['٩٨٧٦٥٤٣٢١', false],
  ])('número de Yape "%s": válido %s', (yape_numero, valid) => {
    expect(eventFormSchema.safeParse({ ...base, yape_numero }).success).toBe(valid)
  })

  it('un titular necesita número, salvo que ya estuviera guardado así', () => {
    const values = { ...base, yape_titular: 'Rosa Paz' }

    expect(eventFormSchema.safeParse(values).error?.issues).toMatchObject([
      { path: ['yape_numero'], message: 'Ingresa el número de Yape del titular' },
    ])
    expect(getEventFormSchema(values).safeParse(values).success).toBe(true)
  })
})

describe('eventSchema', () => {
  it('sin el contenido de la tarjeta (backend anterior), queda vacío', () => {
    const {
      padres: _parents,
      regalo_modo: _mode,
      yape_numero: _yape,
      ...event
    } = withPermissions(TEST_EVENT)

    expect(eventSchema.parse(event)).toMatchObject({
      padres: '',
      regalo_modo: 'opcional',
      yape_numero: '',
    })
  })

  it('sin los datos de enlaces (backend anterior), no avisa nada', () => {
    const { uuid_publico: _uuid, enlace_disponible: _links, ...event } = withPermissions(TEST_EVENT)

    expect(eventSchema.parse(event)).toMatchObject({ enlace_disponible: true })
  })

  it('sin solicitud de desvinculación (backend anterior), no hay ninguna ni se puede pedir', () => {
    const { solicitud_desvinculacion: _request, permisos, ...event } = withPermissions(TEST_EVENT)
    const { solicitar_desvinculacion: _permission, ...permissions } = permisos

    expect(eventSchema.parse({ ...event, permisos: permissions })).toMatchObject({
      solicitud_desvinculacion: null,
      permisos: { solicitar_desvinculacion: false },
    })
  })
})
