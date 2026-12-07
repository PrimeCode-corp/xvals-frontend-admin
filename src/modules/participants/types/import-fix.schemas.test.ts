import { describe, expect, it } from 'vitest'

import { DEFAULT_PARTICIPANT_FIELDS } from '@/modules/settings'

import {
  getCompleteFixFormSchema,
  getImportFixFormSchema,
  IMPORT_IDENTIFY_MESSAGE,
} from './participants.schemas'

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
      ...data,
    },
  ],
})

describe('tabla de corrección de la importación', () => {
  it('registrar solo exige el correo o el celular (y el formato de lo que se llene)', () => {
    const schema = getImportFixFormSchema(DEFAULT_PARTICIPANT_FIELDS)
    expect(schema.safeParse(row({ telefono: '987654321' })).success).toBe(true)
    expect(schema.safeParse(row({ nombres: 'Ana' })).success).toBe(false)
    expect(schema.safeParse(row({ correo: 'ana@correo.com', dni: '12' })).success).toBe(false)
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
      row({ telefono: '987654321', pases_asignados }),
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

  describe('completar: solo lo necesario para encontrar al participante', () => {
    const schema = getCompleteFixFormSchema(DEFAULT_PARTICIPANT_FIELDS)
    const issue = (data: Partial<Record<string, string>>) => {
      const result = schema.safeParse(row(data))
      return result.success ? null : result.error.issues[0]?.message
    }

    it('acepta una fila identificada solo por DNI, sin nombre', () => {
      expect(issue({ dni: '12345678', telefono: '987654321' })).toBeNull()
    })

    it('acepta nombre + apellido paterno + correo o celular, sin DNI', () => {
      expect(issue({ nombres: 'Ana', ap_paterno: 'Torres', telefono: '987654321' })).toBeNull()
      expect(issue({ nombres: 'Ana', ap_paterno: 'Torres', correo: 'ana@correo.com' })).toBeNull()
    })

    it('sin con qué identificarla, lo dice claramente', () => {
      expect(issue({ nombres: 'Ana', telefono: '987654321' })).toBe(IMPORT_IDENTIFY_MESSAGE)
      expect(issue({ telefono: '987654321' })).toBe(IMPORT_IDENTIFY_MESSAGE)
    })

    it('con el DNI inactivo, no sirve para identificar', () => {
      const fields = { ...DEFAULT_PARTICIPANT_FIELDS, dni: { active: false, required: false } }
      const result = getCompleteFixFormSchema(fields).safeParse(row({ dni: '12345678' }))
      expect(result.success).toBe(false)
    })

    it('valida el formato de lo que se llena, pero no el largo de los nombres', () => {
      expect(issue({ dni: '12' })).toBe('El DNI debe tener 8 dígitos')
      expect(
        issue({
          nombres: 'Ana María de los Ángeles del Perpetuo Socorro y Santísima Trinidad Gómez',
          ap_paterno: 'Torres',
          telefono: '987654321',
        }),
      ).toBeNull()
    })
  })
})
