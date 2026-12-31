import { CirclePause, CircleQuestionMark, History, MailCheck, Play, Square } from 'lucide-react'

import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Progress } from '@/shared/components/ui/progress'
import { Spinner } from '@/shared/components/ui/spinner'
import { useCountdown } from '@/shared/hooks/use-countdown'
import { countLabel } from '@/shared/utils/count-label'
import { formatCountdown } from '@/shared/utils/format-countdown'

import type { ISendBatch } from '../hooks/useSendBatch'
import type { SendBatchResult } from '../types/send-batch.schemas'
import { countSkipped, isAwaitingOthers, type ISendBatchPause } from '../utils/send-batch'
import { sendBatchProgressStyles as styles } from './SendBatchProgress.styles'

interface ISendBatchProgressProps<R> {
  batch: ISendBatch<R>
}

/** Avance de un envío por tandas: cuántos van, detenerlo y, en pausa, por qué y cómo seguir. */
export function SendBatchProgress<R extends SendBatchResult>({
  batch,
}: ISendBatchProgressProps<R>) {
  const { status, result, pause, isStopping } = batch
  if (status !== 'running' && status !== 'paused') return null

  const done = result?.total_procesados ?? 0
  const total = done + (result?.pendientes ?? 0)
  const skipped = result ? countSkipped(result) : 0
  const isFinishing = result !== null && isAwaitingOthers(result)

  return (
    <div className={styles.root}>
      {result && (
        <>
          <Progress value={total > 0 ? (done / total) * 100 : 0} aria-label="Avance del envío" />
          <div className={styles.heading} role="status">
            <span className={styles.count}>
              {done} de {total}
            </span>
            <span className={styles.breakdown}>
              {[
                countLabel(result.enviados_exitosos, 'enviado', 'enviados'),
                countLabel(result.fallidos, 'fallido', 'fallidos'),
                result.dudosos > 0 && `${result.dudosos} sin confirmar`,
                skipped > 0 && countLabel(skipped, 'omitido', 'omitidos'),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
        </>
      )}

      {status === 'running' ? (
        <Callout
          tone="info"
          icon={MailCheck}
          title={
            isStopping
              ? 'Deteniendo el envío…'
              : isFinishing
                ? 'Terminando los últimos envíos…'
                : 'Enviando… No cierres esta pestaña'
          }
        >
          {isStopping
            ? 'La tanda en curso termina de enviarse; el resto queda pendiente.'
            : isFinishing
              ? `${countLabel(result.en_curso, 'correo está', 'correos están')} en camino desde otra pestaña u otro envío. Esperamos su resultado: puede tardar alrededor de un minuto.`
              : 'Si la cierras o sales de esta página, la tanda en curso termina de enviarse y el resto queda pendiente. Podrás continuarlo desde Envíos durante 24 horas, y nadie recibirá el mismo correo dos veces.'}
          <div className={styles.actions}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={batch.stop}
              disabled={isStopping}
            >
              {isStopping ? <Spinner /> : <Square />} Detener
            </Button>
          </div>
        </Callout>
      ) : (
        // key: cada pausa empieza su propia cuenta regresiva
        pause && <PauseNotice key={batch.attempt} pause={pause} onResume={batch.resume} />
      )}
    </div>
  )
}

interface IPauseNoticeProps {
  pause: ISendBatchPause
  onResume: () => void
}

function PauseNotice({ pause, onResume }: IPauseNoticeProps) {
  const { remaining, isRunning } = useCountdown(pause.retryIn ?? 0)

  return (
    <Callout tone="warning" icon={CirclePause} title={pause.title}>
      {pause.message}
      {pause.canResume && (
        <div className={styles.actions}>
          <Button type="button" size="sm" onClick={onResume} disabled={isRunning}>
            <Play /> Continuar envío
          </Button>
          {isRunning && (
            <span className={styles.countdown}>Disponible en {formatCountdown(remaining)}</span>
          )}
        </div>
      )}
    </Callout>
  )
}

/** Lo que un resumen de envío debe aclarar: los que no se sabe si llegaron y los que ya lo tenían. */
export function SendBatchNotes({ result }: { result: SendBatchResult }) {
  const uncertain = (result.detalles ?? []).filter((d) => d.resultado?.dudoso)
  const { dudosos, omitidos_ya_enviados: alreadySent, omitidos_dudosos: unconfirmed } = result

  return (
    <>
      {dudosos > 0 && (
        <Callout
          tone="warning"
          icon={CircleQuestionMark}
          title={`${dudosos} sin confirmar: no sabemos si el correo llegó`}
        >
          {uncertain.length > 0 && `${uncertain.map((d) => d.nombre || 'Sin nombre').join(', ')}. `}
          El servicio de correo no respondió a tiempo. No se les reenvía solo, para no repetirlo:
          pregúntales antes de enviarlo otra vez.
        </Callout>
      )}
      {alreadySent > 0 && (
        <Callout tone="info" icon={History}>
          {countLabel(alreadySent, 'omitido', 'omitidos')}: ya lo{' '}
          {alreadySent === 1 ? 'había' : 'habían'} recibido.
        </Callout>
      )}
      {unconfirmed > 0 && (
        <Callout tone="info" icon={CircleQuestionMark}>
          {countLabel(unconfirmed, 'omitido', 'omitidos')}: un envío anterior quedó sin confirmar.
        </Callout>
      )}
    </>
  )
}
