import type { GiftMode } from '../types/events.schemas'

/** Motivos de error de la API relacionados con el evento. */
export const EVENT_ERROR_REASONS = {
  /** Falta `?evento=` y el usuario ve varios. */
  REQUIRED: 'evento_requerido',
  /** No existe o es de otro: el backend no los distingue. */
  NOT_FOUND: 'evento_no_encontrado',
  /** El usuario no tiene ningún evento. */
  NONE: 'sin_evento',
  /** El planner ya tiene todos los eventos de su cupo, contando los archivados. */
  LIMIT: 'limite_eventos',
  /** El anfitrión ya tiene un evento. */
  HOST_HAS_EVENT: 'anfitrion_con_evento',
  /** Al restaurar: la cuenta de quien lo tenía está desactivada o cambió de rol. */
  PLANNER_UNAVAILABLE: 'planner_no_disponible',
  HOST_UNAVAILABLE: 'anfitrion_no_disponible',
  /** El anfitrión pidió desvincularse: el planner no puede quedárselo ni eliminarlo. */
  HOST_REQUEST: 'solicitud_del_anfitrion',
  /** Su invitación web no está publicada: no se invita, ni se piden datos, ni se avisa de cambios. */
  LINKS_UNAVAILABLE: 'enlace_no_disponible',
} as const

export const DEFAULT_TIME_ZONE = 'America/Lima'

export const GIFT_MODES: readonly { value: GiftMode; label: string }[] = [
  { value: 'ninguno', label: 'Sin regalo' },
  { value: 'opcional', label: 'Opcional' },
  { value: 'obligatorio', label: 'Obligatorio' },
]

/** Zonas horarias que ofrece el formulario (la del evento se agrega si no está). */
export const TIME_ZONES: readonly { value: string; label: string }[] = [
  { value: 'America/Lima', label: 'Lima' },
  { value: 'America/Bogota', label: 'Bogotá' },
  { value: 'America/Guayaquil', label: 'Guayaquil' },
  { value: 'America/La_Paz', label: 'La Paz' },
  { value: 'America/Santiago', label: 'Santiago' },
  { value: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires' },
  { value: 'America/Mexico_City', label: 'Ciudad de México' },
  { value: 'America/New_York', label: 'Nueva York' },
  { value: 'Europe/Madrid', label: 'Madrid' },
]
