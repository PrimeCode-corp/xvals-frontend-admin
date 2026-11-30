import { env } from '@/shared/constants/env'

/** Query key factory del módulo assistant. */
export const assistantKeys = {
  all: ['assistant'] as const,
  ask: () => [...assistantKeys.all, 'ask'] as const,
} as const

export const ASSISTANT_WELCOME_MESSAGE =
  '¡Hola! Soy tu asistente de **XVals**. Puedo ayudarte a consultar las estadísticas de los invitados, verificar el estado de Meta WhatsApp WABA o simular el mensaje de invitación.'

export const ASSISTANT_INITIAL_SUGGESTIONS = [
  '¿Cuántos invitados van?',
  'Estado de WhatsApp Meta',
  '¿Cómo se envía una invitación?',
  'Simular mensaje de WhatsApp',
] as const

/** Respuesta del asistente cuando no se puede contactar al backend. */
export const ASSISTANT_OFFLINE_MESSAGE = `Lo siento, no pude conectar con el servidor backend de XVals. Asegúrate de que Django esté corriendo en \`${new URL(env.VITE_API_URL, window.location.origin).origin}\`.`
