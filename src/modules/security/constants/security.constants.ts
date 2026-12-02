/** Motivos de error de /cuenta/* que la interfaz trata de forma especial. */
export const SECURITY_ERROR_REASONS = {
  NO_EMAIL: 'sin_correo',
  ALREADY_ACTIVE: 'ya_activo',
  SEND_FAILED: 'envio_fallido',
  WRONG_CODE: 'codigo_incorrecto',
  CODE_EXPIRED: 'codigo_vencido',
  REQUIRED: 'obligatorio',
} as const

/** A partir de cuántos intentos restantes se avisa al usuario (mismo criterio que el login). */
export const FEW_ATTEMPTS = 3
