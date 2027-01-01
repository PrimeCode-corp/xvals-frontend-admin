import { toast } from 'sonner'

import { parseApiError } from '@/shared/api-client'

import type {
  EnrollmentConfirmation,
  EnrollmentFieldRule,
  EnrollmentFormValues,
  EnrollmentInfo,
  IEnrollmentRules,
  IEnrollRequest,
  Participant,
} from '../types/participants.schemas'
import { emailErrorMessage, UNCERTAIN_EMAIL_MESSAGE } from './email-errors'
import { CHANNEL_LABELS, toastNoticeError } from './notice-toast'

/**
 * Para confirmarlo hay que registrar antes su inscripción: aún no tiene una y se le puede
 * registrar. Con un backend anterior ambas claves valen `false` y se confirma como siempre.
 */
export function needsEnrollment(participant: Participant): boolean {
  return !participant.inscripcion_registrada && canEnroll(participant)
}

/** Lo decide el backend. A quien se le retiraron los datos no se le vuelven a pedir. */
export const canEnroll = (participant: Participant): boolean =>
  participant.puede_inscribir && !participant.anonimizado

/** Con los datos retirados y sin inscripción no se le puede confirmar: ya no hay cómo inscribirlo. */
export const canConfirm = (participant: Participant): boolean =>
  !participant.anonimizado || participant.inscripcion_registrada

/** El backend rechazó confirmarlo (409): aún no tiene inscripción. */
export function isNotEnrolledError(error: unknown): boolean {
  return parseApiError(error)?.motivo === 'sin_inscripcion'
}

/**
 * Qué campos pide el formulario, según la respuesta del backend:
 *
 * - Nombres y apellido paterno: solo si le faltan (si ya los tiene, se muestran sin editar).
 * - Apellido materno: si existe el campo, siempre se puede corregir; se exige solo si le falta.
 * - DNI: solo si le falta (obligatorio) o si es opcional y está vacío.
 * - Alergias y mensaje: si existen, y obligatorios según Ajustes.
 */
export function toEnrollmentRules(info: EnrollmentInfo): IEnrollmentRules {
  const missing = (field: string) => info.datos_faltantes_si_asiste.includes(field)
  const optional = (field: string) => info.datos_opcionales.includes(field)
  const question = (active: boolean, required: boolean): EnrollmentFieldRule =>
    !active ? 'off' : required ? 'required' : 'optional'

  return {
    nombres: missing('nombres') ? 'required' : 'off',
    ap_paterno: missing('ap_paterno') ? 'required' : 'off',
    ap_materno: question(info.campos.ap_materno, missing('ap_materno')),
    dni: missing('dni') ? 'required' : optional('dni') ? 'optional' : 'off',
    alergias: question(info.campos.alergias, info.campos_obligatorios.alergias),
    mensaje: question(info.campos.mensaje, info.campos_obligatorios.mensaje),
    minAge: info.edad_minima,
  }
}

/**
 * Cuerpo de `POST /invitados/:id/inscribir/`: solo los campos que el formulario pidió. Un dato
 * personal vacío no se envía (el backend conserva el que tenga: el apellido materno no se borra
 * desde aquí); alergias y mensaje sí, aunque vayan vacíos.
 */
export function toEnrollRequest(
  values: EnrollmentFormValues,
  rules: IEnrollmentRules,
  notify = false,
): IEnrollRequest {
  const request: IEnrollRequest = { edad: values.edad, consentimiento: 'on' }

  for (const field of ['nombres', 'ap_paterno', 'ap_materno', 'dni'] as const) {
    if (rules[field] !== 'off' && values[field]) request[field] = values[field]
  }
  for (const field of ['alergias', 'mensaje'] as const) {
    if (rules[field] !== 'off') request[field] = values[field]
  }
  if (notify) request.avisar = true
  return request
}

/**
 * Toast de una inscripción ya hecha (`done`) cuando se pidió avisar al invitado. Sin
 * `confirmation`, el backend no llegó a intentar el envío: no se da por enviado.
 */
export function toastEnrollment(done: string, confirmation: EnrollmentConfirmation | null) {
  if (!confirmation) {
    toast.warning(done, {
      description: 'No se le envió la confirmación: no tiene correo o su invitación está anulada.',
    })
  } else if (confirmation.dudoso) {
    toast.warning(done, { description: `Confirmación: ${UNCERTAIN_EMAIL_MESSAGE}` })
  } else if (!confirmation.enviada) {
    toastNoticeError(done, emailErrorMessage(confirmation.code))
  } else {
    const channel = CHANNEL_LABELS[confirmation.canal ?? '']
    toast.success(done, {
      description: channel ? `Confirmación enviada por ${channel}` : 'Confirmación enviada',
    })
  }
}
