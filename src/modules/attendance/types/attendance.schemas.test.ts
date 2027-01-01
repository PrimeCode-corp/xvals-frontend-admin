import { describe, expect, it } from 'vitest'

import { attendanceGuestSchema, attendanceSchema } from './attendance.schemas'

describe('attendanceSchema', () => {
  it('carga con un invitado anonimizado: sin celular, con su mesa y su ingreso', () => {
    const { invitados } = attendanceSchema.parse({
      resumen: { invitados: 1, invitados_ingresados: 1, personas: 3, personas_ingresadas: 3 },
      invitados: [
        {
          id: 7,
          nombre_completo: 'Invitado anonimizado',
          telefono: '',
          estado: 'confirmado',
          puede_ingresar: true,
          pases_extra: 2,
          mesa: { id: 4, numero: 1, nombre: '' },
          ingreso_en: '2026-12-20T20:05:00-05:00',
          extras_ingresados: 2,
          anonimizado: true,
        },
      ],
    })

    expect(invitados[0]).toMatchObject({
      nombre_visible: 'Invitado anonimizado',
      extras_ingresados: 2,
      anonimizado: true,
    })
  })

  it('con un backend que aún no manda la clave, se lee como no anonimizado', () => {
    const guest = {
      id: 1,
      nombre_completo: 'Ana Torres',
      estado: 'confirmado',
      puede_ingresar: true,
      pases_extra: 0,
      mesa: null,
      ingreso_en: null,
      extras_ingresados: 0,
    }
    expect(attendanceGuestSchema.parse(guest).anonimizado).toBe(false)
  })
})
