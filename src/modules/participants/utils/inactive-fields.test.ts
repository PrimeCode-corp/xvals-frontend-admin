import { describe, expect, it } from 'vitest'

import { DEFAULT_PARTICIPANT_FIELDS } from '@/modules/settings'

import { omitInactiveFields } from './inactive-fields'

describe('omitInactiveFields', () => {
  const values = { nombres: 'Ana', ap_materno: 'Luna', dni: '12345678', correo: '' }

  it('con todo activo, no quita nada', () => {
    expect(omitInactiveFields(values, DEFAULT_PARTICIPANT_FIELDS)).toEqual(values)
  })

  it('quita el DNI y el apellido materno si están inactivos', () => {
    const fields = {
      ...DEFAULT_PARTICIPANT_FIELDS,
      dni: { active: false, required: false },
      ap_materno: { active: false, required: false },
    }
    expect(omitInactiveFields(values, fields)).toEqual({ nombres: 'Ana', correo: '' })
  })
})
