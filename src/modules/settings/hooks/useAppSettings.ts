import { useQuery } from '@tanstack/react-query'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'
import type { ParticipantFieldsConfig, ResponseFieldsConfig } from '../types/settings.schemas'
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
 * Qué campos del participante están activos y cuáles son obligatorios (DNI, apellido materno,
 * correo y celular). Mientras carga (o si falla) usa los valores por defecto del backend.
 */
export function useParticipantFields(): ParticipantFieldsConfig {
  const { data } = useAppSettings()
  return data ? toParticipantFields(data) : DEFAULT_PARTICIPANT_FIELDS
}

/**
 * Registro externo (`modo_formulario`): el anfitrión puede registrar solo con correo o celular
 * (al menos uno) y el invitado completa el resto. `false` mientras carga.
 */
export function useGuestFormMode(): boolean {
  const { data } = useAppSettings()
  return data?.modo_formulario ?? false
}

/** Preguntas del formulario de confirmación (alergias y mensaje): activas y obligatorias. */
export function useResponseFields(): ResponseFieldsConfig {
  const { data } = useAppSettings()
  return data ? toResponseFields(data) : DEFAULT_RESPONSE_FIELDS
}
