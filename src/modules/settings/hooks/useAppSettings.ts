import { useQuery } from '@tanstack/react-query'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'
import type { ParticipantFieldsConfig, ResponseFieldsConfig } from '../types/settings.schemas'
import { formatEventDate, quinceaneraFirstName } from '../utils/event-info'
import {
  DEFAULT_PARTICIPANT_FIELDS,
  DEFAULT_RESPONSE_FIELDS,
  toParticipantFields,
  toResponseFields,
} from '../utils/participant-fields'

/** Configuración general del evento (`GET /configuracion/`). */
export function useAppSettings() {
  return useQuery({
    queryKey: settingsKeys.detail(),
    queryFn: settingsService.get,
    staleTime: 5 * 60_000,
  })
}

/**
 * Qué campos del participante están activos y cuáles son obligatorios para el invitado (DNI y
 * apellido materno; correo y celular nunca lo son). Mientras carga (o si falla) usa los valores por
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
