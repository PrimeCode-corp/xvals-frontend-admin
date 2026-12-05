import { describe, expect, it } from 'vitest'

import { appSettingsSchema } from '../types/settings.schemas'
import { toPanelFields, toParticipantFields } from './participant-fields'

describe('regla única de "Obligatorio"', () => {
  it('descarta `modo_formulario` si un backend anterior aún lo manda', () => {
    const settings = appSettingsSchema.parse({ modo_formulario: true, dni_obligatorio: true })

    expect(settings).not.toHaveProperty('modo_formulario')
    expect(settings.dni_obligatorio).toBe(true)
  })

  it('correo y celular nunca son obligatorios para el invitado, mande o no el backend sus claves', () => {
    const withKeys = appSettingsSchema.parse({
      correo_obligatorio: true,
      telefono_obligatorio: true,
    })
    expect(withKeys).not.toHaveProperty('correo_obligatorio')
    expect(withKeys).not.toHaveProperty('telefono_obligatorio')

    for (const settings of [withKeys, appSettingsSchema.parse({})]) {
      const fields = toParticipantFields(settings)
      expect(fields.correo).toEqual({ active: true, required: false })
      expect(fields.telefono).toEqual({ active: true, required: false })
    }
  })

  it('en el panel ningún dato es obligatorio, y los inactivos siguen inactivos', () => {
    const fields = toParticipantFields(
      appSettingsSchema.parse({ dni_activo: false, ap_materno_obligatorio: true }),
    )
    // Para el invitado: nombres y apellido paterno siempre; el materno, por Ajustes
    expect(fields.nombres.required).toBe(true)
    expect(fields.ap_materno.required).toBe(true)

    const panel = toPanelFields(fields)
    expect(Object.values(panel).every((field) => !field.required)).toBe(true)
    expect(panel.dni.active).toBe(false)
    expect(panel.ap_materno.active).toBe(true)
  })
})
