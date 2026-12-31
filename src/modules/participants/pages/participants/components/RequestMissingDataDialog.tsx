import { CircleAlert, CircleCheck, Send } from 'lucide-react'

import { LinksUnavailableNotice, useLinksUnavailableReason } from '@/modules/events'
import { formatFieldNames } from '@/modules/settings'
import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'

import { SendBatchNotes, SendBatchProgress } from '../../../components/SendBatchProgress'
import { useRequestMissingData } from '../../../hooks/useRequestMissingData'
import type { RequestMissingDataResult } from '../../../types/participants.schemas'
import { emailErrorMessage } from '../../../utils/email-errors'
import { countSkipped, failedDetails } from '../../../utils/send-batch'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

/** A quién se le piden los datos: ids concretos (selección o un participante) o todos. */
export interface IRequestMissingDataTarget {
  /** Sin ids: todos los participantes con datos faltantes. */
  ids?: number[]
  /** Cuántos participantes con datos faltantes abarca (para la confirmación). */
  count: number
}

interface IRequestMissingDataDialogProps {
  target: IRequestMissingDataTarget | null
  onClose: () => void
}

/**
 * Pide por correo a los invitados que completen sus datos faltantes: les llega un enlace para
 * verificar su código y llenar lo que les falta. Al terminar muestra el resumen del envío.
 */
export function RequestMissingDataDialog({ target, onClose }: IRequestMissingDataDialogProps) {
  const { batch, request } = useRequestMissingData()
  const { status, result } = batch
  const isUnavailable = useLinksUnavailableReason() !== null

  const close = () => {
    // Enviando, primero hay que detenerlo
    if (status === 'running') return
    onClose()
    batch.reset()
  }

  const send = () => {
    if (target) request(target.ids)
  }

  // Si a todos ya se les pidió lo mismo, no salió ninguno: se puede repetir a propósito
  const alreadyAsked = result ? result.omitidos_ya_enviados + result.omitidos_dudosos : 0
  const canResend = status === 'finished' && result?.total_procesados === 0 && alreadyAsked > 0

  const count = target?.count ?? 0

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className={styles.dialogWide}>
        <DialogHeading
          icon={Send}
          title="Pedir datos faltantes"
          description={
            count === 1
              ? 'Se enviará un correo a 1 participante para que complete sus datos.'
              : `Se enviará un correo a ${count} participantes para que completen sus datos.`
          }
        />

        {status !== 'idle' ? (
          <>
            <SendBatchProgress batch={batch} />
            {status === 'finished' && result && <RequestSummary result={result} />}
            {status !== 'running' && (
              <DialogFooter className={styles.dialogFooter}>
                {canResend && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => request(target?.ids, { resend: true })}
                  >
                    <Send /> Enviar de nuevo
                  </Button>
                )}
                <DialogClose render={<Button type="button" />}>Cerrar</DialogClose>
              </DialogFooter>
            )}
          </>
        ) : (
          <>
            <p className={styles.requestNote}>
              El correo lleva la lista de lo que falta. El invitado verifica su código y llena solo
              eso. Se omite a quien no tiene correo o ya recibió este mismo pedido.
            </p>
            {/* La retiraron con el diálogo abierto */}
            <LinksUnavailableNotice />
            <DialogFooter className={styles.dialogFooter}>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button onClick={send} disabled={count === 0 || isUnavailable}>
                <Send /> Enviar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function RequestSummary({ result }: { result: RequestMissingDataResult }) {
  const failures = failedDetails(result)
  const skipped = result.omitidos_sin_contacto ?? 0

  return (
    <div className={styles.requestSummary}>
      <div className={styles.importStats} aria-label="Resumen del envío">
        <SummaryStat label="Enviados" value={result.enviados_exitosos} tone="success" />
        <SummaryStat
          label="Fallidos"
          value={result.fallidos}
          tone={result.fallidos ? 'danger' : undefined}
        />
        <SummaryStat label="Sin correo" value={skipped} />
      </div>
      {result.total_procesados === 0 && countSkipped(result) === 0 && (
        <Callout tone="info" icon={CircleCheck}>
          No había participantes con datos faltantes a quienes enviar.
        </Callout>
      )}
      <SendBatchNotes result={result} />
      {skipped > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {skipped === 1
            ? '1 participante se omitió por no tener correo registrado.'
            : `${skipped} participantes se omitieron por no tener correo registrado.`}
        </Callout>
      )}
      {result.omitidos_sin_responder > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {result.omitidos_sin_responder === 1
            ? '1 omitido (aún no responde).'
            : `${result.omitidos_sin_responder} omitidos (aún no responden).`}
        </Callout>
      )}
      {result.omitidos_no_asistiran > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {result.omitidos_no_asistiran === 1
            ? '1 omitido (no asistirá).'
            : `${result.omitidos_no_asistiran} omitidos (no asistirán).`}
        </Callout>
      )}
      {result.omitidos_cancelados > 0 && (
        <Callout tone="info" icon={CircleAlert}>
          {result.omitidos_cancelados === 1
            ? '1 omitido (invitación cancelada o anulada).'
            : `${result.omitidos_cancelados} omitidos (invitación cancelada o anulada).`}
        </Callout>
      )}
      {failures.length > 0 && (
        <Callout tone="danger" icon={CircleAlert} title={`${failures.length} envío(s) fallaron`}>
          <ul className={styles.requestFailures}>
            {failures.map((f) => (
              <li key={f.invitado_id}>
                <strong>{f.nombre}</strong>
                {f.faltantes?.length ? ` (falta ${formatFieldNames(f.faltantes)})` : ''} —{' '}
                {emailErrorMessage(f.resultado?.code)}
              </li>
            ))}
          </ul>
        </Callout>
      )}
    </div>
  )
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone?: 'success' | 'danger'
}) {
  return (
    <div className={styles.importStat} data-tone={tone}>
      <span className={styles.importStatValue}>{value}</span>
      <span className={styles.importStatLabel}>{label}</span>
    </div>
  )
}
