import type { FormEvent } from 'react'

import type {
  IConfirmInvitationRequest,
  Invitation,
  InvitationFormValues,
} from '../types/invitation.schemas'

/** Valores iniciales: lo que el invitado ya respondió, o el formulario vacío. */
export function toInvitationFormValues(invitation: Invitation): InvitationFormValues {
  const saved = invitation.acompanantes ?? []
  return {
    pases:
      invitation.pases_confirmados && invitation.pases_confirmados > 0
        ? invitation.pases_confirmados
        : invitation.pases_asignados,
    dni: invitation.dni ?? '',
    fecha_nacimiento: invitation.fecha_nacimiento ?? '',
    restricciones_alimentarias: invitation.restricciones_alimentarias ?? '',
    mensaje: invitation.mensaje_para_quinceanera ?? '',
    consentimiento: Boolean(invitation.consentimiento),
    // Un acompañante por cada pase después del titular.
    acompanantes: Array.from({ length: Math.max(0, invitation.pases_asignados - 1) }, (_, i) => ({
      nombre_completo: saved[i]?.nombre_completo ?? '',
      dni: saved[i]?.dni ?? '',
      fecha_nacimiento: saved[i]?.fecha_nacimiento ?? '',
    })),
  }
}

export function toConfirmRequest(values: InvitationFormValues): IConfirmInvitationRequest {
  return {
    estado: 'confirmado',
    mensaje: values.mensaje,
    pases_confirmados: values.pases,
    dni: values.dni,
    fecha_nacimiento: values.fecha_nacimiento,
    restricciones_alimentarias: values.restricciones_alimentarias,
    consentimiento: values.consentimiento,
    acompanantes: values.acompanantes.slice(0, values.pases - 1).map((a) => ({
      nombre_completo: a.nombre_completo.trim(),
      dni: a.dni.trim(),
      fecha_nacimiento: a.fecha_nacimiento || null,
    })),
  }
}

const TOP_LEVEL_FIELDS = [
  'dni',
  'fecha_nacimiento',
  'restricciones_alimentarias',
  'mensaje',
  'consentimiento',
] as const
const COMPANION_FIELDS = ['nombre_completo', 'dni', 'fecha_nacimiento'] as const

type InvitationFieldPath =
  | (typeof TOP_LEVEL_FIELDS)[number]
  | `acompanantes.${number}.${(typeof COMPANION_FIELDS)[number]}`

const firstMessage = (value: unknown): string | null => {
  if (typeof value === 'string') return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return null
}

/**
 * Errores del backend (`{ errores: { campo: [msg], acompanantes: [{ dni: [msg] }] } }`)
 * como rutas del formulario.
 */
export function mapBackendErrors(data: unknown): [InvitationFieldPath, string][] {
  if (typeof data !== 'object' || data === null || !('errores' in data)) return []
  const errores = data.errores
  if (typeof errores !== 'object' || errores === null) return []

  const result: [InvitationFieldPath, string][] = []
  for (const [field, value] of Object.entries(errores)) {
    if (field === 'acompanantes' && Array.isArray(value)) {
      value.forEach((companionErrors: unknown, i) => {
        if (typeof companionErrors !== 'object' || companionErrors === null) return
        for (const [sub, subValue] of Object.entries(companionErrors)) {
          const name = COMPANION_FIELDS.find((f) => f === sub)
          const message = firstMessage(subValue)
          if (name && message) result.push([`acompanantes.${i}.${name}`, message])
        }
      })
      continue
    }
    const name = TOP_LEVEL_FIELDS.find((f) => f === field)
    const message = firstMessage(value)
    if (name && message) result.push([name, message])
  }
  return result
}

/** Deja solo dígitos mientras se escribe (DNI). Se ejecuta antes del `onChange` de RHF. */
export function keepDigits(event: FormEvent<HTMLInputElement>) {
  const input = event.currentTarget
  input.value = input.value.replace(/\D/g, '').slice(0, 8)
}
