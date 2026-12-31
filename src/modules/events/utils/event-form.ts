import { DEFAULT_TIME_ZONE, TIME_ZONES } from '../constants/events.constants'
import type {
  CreateEventRequest,
  EventFormValues,
  QuinceEvent,
  UpdateEventRequest,
} from '../types/events.schemas'

/** `20:00:00` → `20:00`. */
export const formatEventTime = (time: string | null): string => time?.slice(0, 5) ?? ''

export function toEventFormValues(event: QuinceEvent | null): EventFormValues {
  return {
    nombre_quinceanera: event?.nombre_quinceanera ?? '',
    fecha: event?.fecha ?? '',
    hora: formatEventTime(event?.hora ?? null),
    zona_horaria: event?.zona_horaria || DEFAULT_TIME_ZONE,
    lugar_nombre: event?.lugar_nombre ?? '',
    lugar_direccion: event?.lugar_direccion ?? '',
    lugar_maps_url: event?.lugar_maps_url ?? '',
    codigo_vestimenta: event?.codigo_vestimenta ?? '',
    nombre_completo_quinceanera: event?.nombre_completo_quinceanera ?? '',
    padres: event?.padres ?? '',
    padrinos: event?.padrinos ?? '',
    lugar_referencia: event?.lugar_referencia ?? '',
    lugar_referencia_maps_url: event?.lugar_referencia_maps_url ?? '',
    regalo_modo: event?.regalo_modo ?? 'opcional',
    regalo_texto: event?.regalo_texto ?? '',
    yape_titular: event?.yape_titular ?? '',
    yape_numero: event?.yape_numero ?? '',
  }
}

export const toEventRequest = (values: EventFormValues): CreateEventRequest => ({
  ...values,
  fecha: values.fecha || null,
  hora: values.hora || null,
})

/**
 * Solo lo que cambió: no pisa lo que otra persona haya editado mientras tanto, y el backend no vuelve
 * a validar lo que ya estaba guardado.
 */
export function toEventChanges(
  initial: EventFormValues,
  values: EventFormValues,
): UpdateEventRequest {
  const before = toEventRequest(initial)
  return Object.fromEntries(
    Object.entries(toEventRequest(values)).filter(
      ([field, value]) => value !== before[field as keyof CreateEventRequest],
    ),
  )
}

/** Zonas del selector; la actual se agrega si no es una de las habituales. */
export function timeZoneOptions(current: string) {
  if (TIME_ZONES.some(({ value }) => value === current)) return TIME_ZONES
  return [{ value: current, label: current }, ...TIME_ZONES]
}
