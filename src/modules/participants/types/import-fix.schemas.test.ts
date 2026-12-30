import { describe, expect, it } from 'vitest'

import { DEFAULT_PARTICIPANT_FIELDS } from '@/modules/settings'

import { getImportFixFormSchema } from './participants.schemas'

const row = (data: Partial<Record<string, string>>) => ({
  filas: [
    {
      fila: 2,
      nombres: '',
      ap_paterno: '',
      ap_materno: '',
      dni: '',
      correo: '',
      telefono: '',
      pases_asignados: '',
      ...data,
    },
  ],
})

const CONTACT = { correo: 'ana@correo.com', telefono: '987654321' }

describe('tabla de corrección de la importación', () => {
  it('registrar solo exige el correo y el celular (y el formato de lo que se llene)', () => {
    const schema = getImportFixFormSchema(DEFAULT_PARTICIPANT_FIELDS)
    expect(schema.safeParse(row(CONTACT)).success).toBe(true)
    expect(schema.safeParse(row({ telefono: '987654321' })).success).toBe(false)
    expect(schema.safeParse(row({ correo: 'ana@correo.com' })).success).toBe(false)
    expect(schema.safeParse(row({ nombres: 'Ana' })).success).toBe(false)
    expect(schema.safeParse(row({ ...CONTACT, dni: '12' })).success).toBe(false)
  })

  it.each([
    ['', null],
    ['0', null],
    [' 19 ', null],
    ['20', 'Máximo 19 pases extra'],
    ['-1', 'No puede ser negativo'],
    ['1.5', 'Debe ser un número entero'],
    ['dos', 'Ingresa un número'],
  ])('pases extra "%s": %s', (pases_asignados, message) => {
    const result = getImportFixFormSchema(DEFAULT_PARTICIPANT_FIELDS).safeParse(
      row({ ...CONTACT, pases_asignados }),
    )
    expect(result.error?.issues[0]?.message ?? null).toBe(message)
  })

  it('con DNI inactivo, no lo valida', () => {
    const fields = { ...DEFAULT_PARTICIPANT_FIELDS, dni: { active: false, required: false } }
    const schema = getImportFixFormSchema(fields)
    expect(
      schema.safeParse(
        row({
          nombres: 'Ana',
          ap_paterno: 'Torres',
          dni: 'no-valida',
          correo: 'ana@correo.com',
          telefono: '987654321',
        }),
      ).success,
    ).toBe(true)
  })
})
