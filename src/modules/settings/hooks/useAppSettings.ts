import { useQuery } from '@tanstack/react-query'

import { settingsKeys } from '../constants/settings.keys'
import { settingsService } from '../services/settings.service'
import type { ParticipantFieldsConfig } from '../types/settings.schemas'
import { DEFAULT_PARTICIPANT_FIELDS, toParticipantFields } from '../utils/participant-fields'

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
