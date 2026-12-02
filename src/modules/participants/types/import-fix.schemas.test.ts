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

describe('tabla de corrección de la importación (registro interno)', () => {
  it('registrar exige los obligatorios de Ajustes', () => {
    const schema = getImportFixFormSchema(DEFAULT_PARTICIPANT_FIELDS)
    expect(schema.safeParse(row({ nombres: 'Ana', telefono: '987654321' })).success).toBe(false)
    expect(
      schema.safeParse(
        row({
          nombres: 'Ana',
          ap_paterno: 'Torres',
          dni: '12345678',
          correo: 'ana@correo.com',
          telefono: '987654321',
        }),
      ).success,
    ).toBe(true)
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

    it('acepta una fila identificada solo por DNI, sin nombre (registro externo)', () => {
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
