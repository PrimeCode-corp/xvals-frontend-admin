export const API_REFERENCE_ROUTES = {
  PAGE: '/endpoints',
} as const

export interface IApiEndpoint {
  method: string
  path: string
  name: string
  description: string
  headers: string[]
  payload: string
  usoXVals: string
}

/** Endpoints externos (Meta Graph API v21.0 y Mailtrap) que usa el backend de XVals. */
export const API_ENDPOINTS: IApiEndpoint[] = [
  {
    method: 'GET',
    path: 'https://graph.facebook.com/v21.0/{phone_number_id}',
    name: 'Validación del Número Emisor y Calidad',
    description:
      'Verifica la autenticidad del Phone Number ID, token de acceso, nombre verificado para WhatsApp y nivel de calidad (GREEN / YELLOW / RED).',
    headers: ['Authorization: Bearer <ACCESS_TOKEN>'],
    payload: 'Ninguno (Query estándar de Meta Graph API)',
    usoXVals: 'Botón "Probar Conexión con Meta API" en el módulo WABA.',
  },
  {
    method: 'POST',
    path: 'https://graph.facebook.com/v21.0/{phone_number_id}/messages',
    name: 'Envío de Plantilla Oficial de Invitación',
    description:
      'Envía el mensaje estructurado de plantilla de utilidad aprobada ("invitacion_quince") con botón interactivo de enlace dinámico.',
    headers: ['Authorization: Bearer <ACCESS_TOKEN>', 'Content-Type: application/json'],
    payload: `{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "+51987654321",
  "type": "template",
  "template": {
    "name": "invitacion_quince",
    "language": { "code": "es" },
    "components": [
      {
        "type": "body",
        "parameters": [
          { "type": "text", "text": "Kary Luisa Borbor" },
          { "type": "text", "text": "Amanda" },
          { "type": "text", "text": "3" }
        ]
      },
      {
        "type": "button",
        "sub_type": "url",
        "index": "0",
        "parameters": [
          { "type": "text", "text": "7R5fdLZNNLixTvheS1DkLA" }
        ]
      }
    ]
  }
}`,
    usoXVals: 'Envío oficial individual o masivo en tandas desde Participantes y Envíos Masivos.',
  },
  {
    method: 'POST',
    path: 'https://graph.facebook.com/v21.0/{phone_number_id}/messages',
    name: 'Envío de Mensajes de Texto Directo / Chat',
    description:
      'Permite comunicación bidireccional y mensajes libres de seguimiento a través de WhatsApp.',
    headers: ['Authorization: Bearer <ACCESS_TOKEN>', 'Content-Type: application/json'],
    payload: `{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "+51987654321",
  "type": "text",
  "text": {
    "preview_url": true,
    "body": "Hola Kary Luisa, ¿tienes alguna duda sobre tu pase para los XV?"
  }
}`,
    usoXVals:
      'Módulo "Chat con Invitados" para responder y chatear directamente con cada participante.',
  },
  {
    method: 'GET / POST',
    path: '/api/webhook/whatsapp/ (Webhook de Retorno)',
    name: 'Meta Webhooks (Estados de Entrega y Mensajes Entrantes)',
    description:
      'Meta envía notificaciones en tiempo real cuando un mensaje es entregado, leído o cuando el invitado responde.',
    headers: ['X-Hub-Signature-256 (Firma de seguridad de Meta)'],
    payload: `{
  "entry": [{
    "changes": [{
      "value": {
        "statuses": [{ "id": "wamid.HBg...", "status": "delivered / read" }],
        "messages": [{ "from": "51987654321", "text": { "body": "Confirmo 2 pases" } }]
      }
    }]
  }]
}`,
    usoXVals:
      'Actualización automática del estado del envío (Entregado ✓✓ / Leído) y recepción de respuestas.',
  },
  {
    method: 'POST',
    path: 'https://send.api.mailtrap.io/api/send  (Sandbox: https://sandbox.api.mailtrap.io/api/send/{inbox_id})',
    name: 'Envío de Invitación por Correo (Mailtrap)',
    description:
      'Envía el correo HTML de invitación con el botón de confirmación. Devuelve el message_id que se guarda en el historial de envíos.',
    headers: ['Authorization: Bearer <MAILTRAP_API_TOKEN>', 'Content-Type: application/json'],
    payload: `{
  "from": { "email": "invitaciones@tudominio.com", "name": "XVals Invitaciones" },
  "to": [{ "email": "kary@example.com", "name": "Kary Luisa Borbor" }],
  "subject": "✨ Invitación — XV de Amanda",
  "html": "<html>…</html>",
  "text": "Invitación Oficial — XV de Amanda …",
  "category": "invitacion"
}`,
    usoXVals: 'Botón de correo en Participantes y envío masivo por correo en el módulo Envíos.',
  },
]
