import { AxiosError } from 'axios'

import { getErrorMessage, getErrorStatus } from '@/shared/api-client'

import type { SendBatchResult } from '../types/send-batch.schemas'

/** Por qué se detuvo un envío que no ha terminado. */
export interface ISendBatchPause {
  title: string
  message: string
  /** Segundos que conviene esperar antes de continuar. */
  retryIn: number | null
  canResume: boolean
}

/** Clave de un envío: repetir la petición con la misma devuelve el mismo lote. */
export function createSendKey(): string {
  // `crypto.randomUUID` no existe en http fuera de localhost (p. ej. probar desde un teléfono)
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

const PAUSES_BY_REASON: Record<string, Pick<ISendBatchPause, 'title' | 'message'>> = {
  limite_proveedor: {
    title: 'El servicio de correo llegó a su límite de envíos',
    message: 'Espera un momento y continúa: seguirá con los que faltan.',
  },
  proveedor_no_responde: {
    title: 'El servicio de correo no responde',
    message: 'Espera un momento y continúa: seguirá con los que faltan.',
  },
  credenciales_rechazadas: {
    title: 'El servicio de correo rechazó las credenciales',
    message: 'Pide a la administración que las revise en Integraciones y luego continúa.',
  },
  correo_sin_configurar: {
    title: 'El envío de correos no está configurado',
    message: 'Pide a la administración que lo complete en Integraciones y luego continúa.',
  },
  enlace_no_disponible: {
    title: 'La invitación web de este quinceaños no está publicada',
    message:
      'Los que faltan quedan pendientes. Cuando se vuelva a publicar, continúa: hay 24 horas desde que empezó el envío.',
  },
}

const EVENT_DELETED_REASON = 'evento_eliminado'

function pauseByReason({ motivo, reintentar_en }: NonNullable<SendBatchResult['detenido']>) {
  if (motivo === EVENT_DELETED_REASON) {
    return {
      title: 'El quinceaños se eliminó',
      message: 'No se enviarán los correos que faltan.',
      retryIn: null,
      canResume: false,
    }
  }
  return {
    ...(PAUSES_BY_REASON[motivo] ?? {
      title: 'El envío se detuvo',
      message: 'Continúa más tarde; si vuelve a pasar, avisa a la administración.',
    }),
    retryIn: reintentar_en ?? null,
    canResume: true,
  }
}

const STOPPED_BY_USER: ISendBatchPause = {
  title: 'Envío en pausa',
  message: 'Al continuar seguirá con los que faltan.',
  retryIn: null,
  canResume: true,
}

const NOT_ADVANCING: ISendBatchPause = {
  title: 'El envío no avanza',
  message: 'Puede que esté en marcha en otra pestaña. Espera un momento y continúa.',
  retryIn: null,
  canResume: true,
}

/** Sin respuesta, o con un fallo del servidor: la tanda pudo haber salido. */
const isUncertain = (error: unknown) =>
  error instanceof AxiosError && (!error.response || error.response.status >= 500)

function pauseByError(error: unknown): ISendBatchPause {
  if (isUncertain(error)) {
    return {
      title: 'Se perdió la conexión con el servidor',
      message: 'Al continuar retomará donde quedó, sin repetir los correos que ya salieron.',
      retryIn: null,
      canResume: true,
    }
  }
  return {
    title: 'No se pudo continuar el envío',
    message: getErrorMessage(error),
    retryIn: null,
    canResume: getErrorStatus(error) !== 404,
  }
}

/** Suma una tanda a lo anterior: sus contadores pasan a ser los de todo el lote. */
export function accumulateBatch<R extends SendBatchResult>(previous: R | null, next: R): R {
  const sent =
    next.acumulado?.enviados ?? (previous?.enviados_exitosos ?? 0) + next.enviados_exitosos
  const failed = next.acumulado?.fallidos ?? (previous?.fallidos ?? 0) + next.fallidos
  const uncertain = next.acumulado?.dudosos ?? (previous?.dudosos ?? 0) + next.dudosos

  const details = new Map(
    [...(previous?.detalles ?? []), ...(next.detalles ?? [])].map((d) => [d.invitado_id, d]),
  )

  return {
    // Con sus `omitidos_*`, que el backend calcula en cada respuesta para todo el lote
    ...next,
    enviados_exitosos: sent,
    fallidos: failed,
    dudosos: uncertain,
    total_procesados: sent + failed + uncertain,
    retomado: previous?.retomado || next.retomado,
    detalles: [...details.values()],
  }
}

/** Cuántos quedaron fuera del envío, por cualquier motivo. */
export function countSkipped(result: SendBatchResult): number {
  return Object.entries(result).reduce(
    (total, [key, value]) =>
      key.startsWith('omitidos_') && typeof value === 'number' ? total + value : total,
    0,
  )
}

/** Los que no salieron. Los dudosos no cuentan: pudieron llegar. */
export function failedDetails<R extends SendBatchResult>(
  result: R,
): NonNullable<R['detalles']>[number][] {
  return (result.detalles ?? []).filter(
    ({ resultado }) => resultado && !resultado.success && !resultado.dudoso,
  )
}

/** No queda nadie a quien enviar: solo falta el resultado de lo que envía otra petición. */
export const isAwaitingOthers = ({ pendientes, en_curso: inFlight }: SendBatchResult): boolean =>
  pendientes > 0 && pendientes === inFlight

/** Espera antes de la siguiente tanda si ahora no hay nada que enviar. */
const IDLE_WAIT_MS = 3_000
/** Sin cambios: algo no va bien. El backend da por perdido un envío en curso a los 60 s. */
const STALLED_AFTER_MS = 75_000

const wait = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

export interface ISendBatchOutcome<R> {
  /** Todo lo enviado hasta ahora; `null` si no llegó ni la primera respuesta. */
  result: R | null
  /** `null`: terminó. */
  pause: ISendBatchPause | null
}

interface IRunSendBatchOptions<R> {
  /** Abre el lote. Repetirla con la misma clave no lo duplica. */
  start: () => Promise<R>
  resume: (batchId: number) => Promise<R>
  /** Lo que ya se llevaba, al continuar uno en pausa. */
  previous?: R | null
  onProgress?: (result: R) => void
  shouldStop?: () => boolean
}

/**
 * Pide tandas, una tras otra, hasta que el envío termine, se detenga o falle. No reintenta por su
 * cuenta. Lanza solo si el backend rechaza abrirlo (nada se envió).
 */
export async function runSendBatch<R extends SendBatchResult>({
  start,
  resume,
  previous = null,
  onProgress,
  shouldStop,
}: IRunSendBatchOptions<R>): Promise<ISendBatchOutcome<R>> {
  let result = previous
  let lastChange = Date.now()

  for (;;) {
    const batchId = result?.lote
    let next: R
    try {
      // Una tanda a la vez: cada una depende de la anterior
      // oxlint-disable-next-line no-await-in-loop
      next = await (batchId == null ? start() : resume(batchId))
    } catch (error) {
      if (!result && !isUncertain(error)) throw error
      return { result, pause: pauseByError(error) }
    }

    // Otra pestaña puede estar enviando el mismo lote: entre las dos se reparten a los que faltan
    const isIdle = next.total_procesados === 0
    if (!isIdle || next.pendientes !== result?.pendientes || next.en_curso !== result.en_curso) {
      lastChange = Date.now()
    }
    result = accumulateBatch(result, next)
    onProgress?.(result)

    // Sin lote no hay cómo pedir la siguiente (backend anterior)
    if (next.terminado || next.lote == null) return { result, pause: null }
    if (next.detenido) return { result, pause: pauseByReason(next.detenido) }
    if (Date.now() - lastChange >= STALLED_AFTER_MS) return { result, pause: NOT_ADVANCING }
    // Si ahora no hay nada que enviar, no se pide la siguiente enseguida
    // oxlint-disable-next-line no-await-in-loop
    if ((isIdle || isAwaitingOthers(next)) && !shouldStop?.()) await wait(IDLE_WAIT_MS)
    if (shouldStop?.()) return { result, pause: STOPPED_BY_USER }
  }
}
