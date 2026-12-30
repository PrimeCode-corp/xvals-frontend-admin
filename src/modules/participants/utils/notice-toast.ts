import { type ExternalToast, toast } from 'sonner'

import type { NoticeResult } from '../types/participants.schemas'
import { emailErrorMessage } from './email-errors'
import { failedDetails, type ISendBatchPause } from './send-batch'

export const CHANNEL_LABELS: Record<string, string> = { correo: 'correo', whatsapp: 'WhatsApp' }

/** Un aviso con fallos da tiempo a leer el motivo. */
const FAILURE_DURATION = 15_000

/** Al eliminar, a quien no se avisó ya no está en la lista: el toast queda hasta que se cierre. */
export const PERSISTENT_TOAST: ExternalToast = { duration: Infinity, closeButton: true }

/** Resumen del aviso en una línea: enviados, errores y omitidos con su motivo. */
export function describeNotice(result: NoticeResult): string {
  const parts: string[] = []

  if (result.enviados_exitosos === 1) {
    const sent = result.detalles.find((d) => d.resultado?.success)
    const channel = CHANNEL_LABELS[sent?.canal ?? '']
    parts.push(channel ? `1 aviso enviado por ${channel}` : '1 aviso enviado')
  } else if (result.enviados_exitosos > 1) {
    parts.push(`${result.enviados_exitosos} avisos enviados`)
  }

  const failures = failedDetails(result)
  // Todos los nombres, agrupados por error
  const namesByError = new Map<string, string[]>()
  for (const { nombre, resultado } of failures) {
    const error = emailErrorMessage(resultado?.code)
    namesByError.set(error, [...(namesByError.get(error) ?? []), nombre || 'Sin nombre'])
  }
  for (const [error, names] of namesByError) {
    // Con un solo invitado, su nombre ya está en el título
    parts.push(result.total_procesados <= 1 ? error : `${names.join(', ')}: ${error}`)
  }

  if (result.dudosos > 0) {
    const names = result.detalles
      .filter((d) => d.resultado?.dudoso)
      .map((d) => d.nombre || 'Sin nombre')
    const who = result.total_procesados > 1 && names.length > 0 ? ` (${names.join(', ')})` : ''
    parts.push(`No se pudo confirmar si llegó${who}: el servicio de correo no respondió`)
  }

  const skipped: [number, string][] = [
    [result.omitidos_sin_contacto, 'sin correo registrado'],
    [result.omitidos_sin_invitacion, 'no había recibido la invitación'],
    [result.omitidos_ya_enviados, 'ya había recibido este mismo aviso'],
    [result.omitidos_dudosos, 'un aviso anterior quedó sin confirmar'],
  ]
  for (const [count, reason] of skipped) {
    if (count > 0) parts.push(`${count} sin avisar (${reason})`)
  }

  const cancelled = result.omitidos_cancelados
  if (cancelled > 0) {
    parts.push(
      cancelled === 1
        ? '1 ya tenía la invitación cancelada: no se le avisó de nuevo'
        : `${cancelled} ya tenían la invitación cancelada: no se les avisó de nuevo`,
    )
  }

  return parts.length > 0 ? parts.join(' · ') : 'No se envió ningún aviso'
}

/**
 * Toast de una acción ya hecha (`done`) y de su aviso. La acción vale aunque el aviso falle o quede
 * pendiente (`pause`).
 */
export function toastWithNotice(
  done: string,
  result: NoticeResult,
  failureOptions: ExternalToast = { duration: FAILURE_DURATION },
  pause: ISendBatchPause | null = null,
) {
  const { enviados_exitosos: sent, fallidos: failed } = result
  if (pause) {
    toast.warning(`${done}, pero falta avisarle`, {
      description: pause.canResume
        ? `${pause.title}. Continúa el aviso desde Envíos.`
        : `${pause.title}. ${pause.message}`,
      ...failureOptions,
    })
    return
  }

  const description = describeNotice(result)

  if (failed > 0) {
    const suffix = sent > 0 ? `, pero no se pudo avisar a ${failed}` : ', pero no se pudo avisar'
    toast.warning(`${done}${suffix}`, { description, ...failureOptions })
  } else if (sent === 0 || result.dudosos > 0) {
    toast.warning(done, { description, ...(result.dudosos > 0 && failureOptions) })
  } else {
    toast.success(done, { description })
  }
}

/** La acción se hizo, pero la petición del aviso falló (red, permisos…). */
export function toastNoticeError(done: string, message: string) {
  toast.warning(`${done}, pero no se pudo avisar`, {
    description: message,
    duration: FAILURE_DURATION,
  })
}
