import { describe, expect, it } from 'vitest'

import { TEST_EVENT, withPermissions } from '@/test/msw/handlers'

import { eventSchema } from '../types/events.schemas'
import { toEventChanges, toEventFormValues } from './event-form'

const initial = toEventFormValues(eventSchema.parse(withPermissions(TEST_EVENT)))

describe('toEventFormValues', () => {
  it('no incluye la referencia: es de solo lectura y no se envía', () => {
    expect(initial).not.toHaveProperty('referencia')
  })
})

describe('toEventChanges', () => {
  it('sin cambios, no envía ningún campo', () => {
    expect(toEventChanges(initial, { ...initial })).toEqual({})
  })

  it('envía solo lo que cambió, también lo que se vació', () => {
    expect(
      toEventChanges(initial, { ...initial, padres: 'Rosa Paz', fecha: '', codigo_vestimenta: '' }),
    ).toEqual({ padres: 'Rosa Paz', fecha: null, codigo_vestimenta: '' })
  })
})
