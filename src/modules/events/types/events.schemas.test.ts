import { describe, expect, it } from 'vitest'

import { TEST_EVENT, withPermissions } from '@/test/msw/handlers'

import { toEventFormValues } from '../utils/event-form'
import { eventFormSchema, eventSchema } from './events.schemas'

const base = { ...toEventFormValues(null), nombre_quinceanera: 'Lucía' }
const MAPS_PREFIX = 'https://maps.app.goo.gl/'

describe('eventFormSchema', () => {
  it('acepta vacío todo lo que no es el nombre', () => {
    expect(eventFormSchema.safeParse(base).success).toBe(true)
  })

  it.each([
    ['nombre_quinceanera', 150, ''],
    ['lugar_nombre', 150, ''],
    ['lugar_direccion', 255, ''],
    ['lugar_maps_url', 500, MAPS_PREFIX],
    ['codigo_vestimenta', 150, ''],
  ] as const)('%s admite hasta %i caracteres', (field, max, prefix) => {
    const parse = (length: number) =>
      eventFormSchema.safeParse({ ...base, [field]: prefix.padEnd(length, 'a') })

    expect(parse(max).success).toBe(true)
    expect(parse(max + 1).error?.issues).toMatchObject([
      { path: [field], message: `Usa como máximo ${max} caracteres` },
    ])
  })
})

describe('eventSchema', () => {
  it('sin los datos de enlaces (backend anterior), no avisa nada', () => {
    const { uuid_publico: _uuid, enlace_disponible: _links, ...event } = withPermissions(TEST_EVENT)

    expect(eventSchema.parse(event)).toMatchObject({ enlace_disponible: true })
  })
})
