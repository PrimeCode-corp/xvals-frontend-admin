import { useQuery } from '@tanstack/react-query'

import { useEventId } from '@/modules/events'
import { formatEventDate, quinceaneraFirstName } from '@/shared/utils/event-info'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'
import type { ParticipantFieldsConfig, ResponseFieldsConfig } from '../types/settings.schemas'
import { formatEventDateTime } from '../utils/event-info'
import {
  DEFAULT_PARTICIPANT_FIELDS,
  DEFAULT_RESPONSE_FIELDS,
  toParticipantFields,
  toResponseFields,
} from '../utils/participant-fields'
import { isDeadlinePassed, timeZoneLabel } from '../utils/response-deadline'

/** Configuración general del evento de la URL (`GET /configuracion/`). */
export function useAppSettings() {
  const eventId = useEventId()

  return useQuery({
    queryKey: settingsKeys.detail(eventId),
    queryFn: () => settingsService.get(eventId),
    staleTime: 5 * 60_000,
  })
}

/**
 * Qué campos del participante están activos y cuáles son obligatorios para el invitado (DNI y
 * apellido materno; correo y celular siempre lo son). Mientras carga (o si falla) usa los valores por
 * defecto del backend.
 */
export function useParticipantFields(): ParticipantFieldsConfig {
  const { data } = useAppSettings()
  return data ? toParticipantFields(data) : DEFAULT_PARTICIPANT_FIELDS
}

/** Preguntas del formulario de confirmación (alergias y mensaje): activas y obligatorias. */
export function useResponseFields(): ResponseFieldsConfig {
  const { data } = useAppSettings()
  return data ? toResponseFields(data) : DEFAULT_RESPONSE_FIELDS
}

export interface IEventInfo {
  /** Nombre de pila de la quinceañera. `null` mientras carga o si la configuración no lo trae. */
  firstName: string | null
  /** Fecha del evento ya formateada ("21 de diciembre, 2026"). `null` si no hay fecha. */
  date: string | null
}

/** Nombre y fecha del evento, de la configuración. Sin respaldos: lo que falta queda en `null`. */
export function useEventInfo(): IEventInfo {
  const { data } = useAppSettings()
  return {
    firstName: quinceaneraFirstName(data?.nombre_quinceanera) || null,
    date: formatEventDate(data?.fecha_evento),
  }
}

export interface IResponseDeadline {
  /** Fecha y hora del evento ya formateadas ("20 de diciembre de 2026, 6:00 p. m."). `null` = sin límite. */
  date: string | null
  /** "hora de Lima" (o "hora del evento" si el backend no manda la zona). */
  zone: string
  /** El plazo ya pasó: los invitados no pueden responder desde su enlace. */
  closed: boolean
}

/** Fecha límite para que los invitados respondan. Mientras carga, sin límite. */
export function useResponseDeadline(): IResponseDeadline {
  const { data } = useAppSettings()
  const iso = data?.fecha_limite_respuesta
  const date = formatEventDateTime(iso)
  return {
    date,
    zone: timeZoneLabel(data?.zona_horaria),
    closed: date !== null && isDeadlinePassed(iso),
  }
}
