/**
 * Textos propios según el `code` de un correo que no salió. El `error` que lo acompaña puede ser el
 * texto del proveedor (a veces en inglés) o un detalle de red: no se muestra a quien opera.
 */
const EMAIL_ERROR_MESSAGES: Record<string, string> = {
  CONFIG_MISSING:
    'El envío de correos no está configurado. Pide a la administración que lo complete en Integraciones.',
  INVALID_EMAIL: 'El correo registrado no es válido. Corrígelo e inténtalo de nuevo.',
  NETWORK_ERROR: 'No se pudo contactar al servicio de correo. Inténtalo de nuevo en unos minutos.',
  '429': 'Se alcanzó el límite de envíos del servicio de correo. Inténtalo de nuevo más tarde.',
  SIN_TIEMPO: 'No se alcanzó a enviar: se agotó el tiempo. Inténtalo de nuevo.',
  EVENTO_ELIMINADO: 'El quinceaños se eliminó antes de enviar el correo.',
}

const DEFAULT_EMAIL_ERROR =
  'El servicio de correo no pudo enviarlo. Inténtalo de nuevo; si sigue fallando, avisa a la administración.'

/** Por qué no salió un correo, en palabras de quien opera. Sin `code` o con uno nuevo, un texto genérico. */
export function emailErrorMessage(code: string | number | null | undefined): string {
  return EMAIL_ERROR_MESSAGES[String(code)] ?? DEFAULT_EMAIL_ERROR
}
