import { describe, expect, it } from 'vitest'

import { chatMessageListSchema } from './chat.schemas'

describe('chatMessageListSchema', () => {
  it('carga la conversación de un invitado anonimizado: los mensajes llegan sin texto', () => {
    const message = {
      id: 41,
      invitado: 7,
      remitente: 'invitado',
      texto: '',
      tipo: 'texto',
      proveedor_id: '',
      estado: 'entregado',
      error_detalle: '',
      creado_en: '2026-11-20T10:00:00-05:00',
    }

    expect(
      chatMessageListSchema.parse([message, { ...message, id: 42, remitente: 'anfitrion' }]),
    ).toHaveLength(2)
  })
})
