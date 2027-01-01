import { describe, expect, it } from 'vitest'

import { deliveryListSchema } from './deliveries.schemas'

describe('deliveryListSchema', () => {
  it('carga los envíos de un invitado anonimizado: sin destino ni detalle del error', () => {
    const delivery = {
      id: 31,
      invitado: 7,
      invitado_nombre: 'Invitado anonimizado',
      canal: 'correo',
      destino: '',
      estado: 'enviado',
      dudoso: false,
      proveedor_id: 'abc-123',
      error_codigo: '',
      error_detalle: '',
      intentos: 1,
      enviado_en: '2026-11-20T10:00:00-05:00',
      creado_en: '2026-11-20T10:00:00-05:00',
    }
    const failed = {
      ...delivery,
      id: 32,
      estado: 'fallido',
      proveedor_id: '',
      error_codigo: '550',
      enviado_en: null,
    }

    expect(deliveryListSchema.parse([delivery, failed])).toHaveLength(2)
  })
})
