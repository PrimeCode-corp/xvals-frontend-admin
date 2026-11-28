export const CHAT_ROUTES = {
  PAGE: '/chat',
} as const

/** Remitente de los mensajes enviados desde el panel. */
export const HOST_SENDER = 'anfitrion'

/** Respuestas de ejemplo para simular que el invitado contesta (pruebas). */
export const SAMPLE_REPLIES = [
  '¡Hola! Muchas gracias por la invitación. Confirmo que iremos los 2.',
  'Buenas tardes, confirmo nuestra asistencia con todo gusto.',
  'Hola Amanda, lamentablemente no podremos asistir ese día. ¡Muchas felicidades!',
  '¿A qué hora empieza la recepción en el local?',
] as const
