export const INTEGRATIONS_ROUTES = {
  PAGE: '/integraciones',
} as const

/** Valores por defecto de la plantilla de WhatsApp si el backend aún no tiene configuración. */
export const DEFAULT_WABA_TEMPLATE = {
  TEMPLATE_NAME: 'invitacion_quince',
  LANGUAGE_CODE: 'es',
} as const

export const DEFAULT_MAILTRAP_SENDER_NAME = 'XVals Invitaciones'
