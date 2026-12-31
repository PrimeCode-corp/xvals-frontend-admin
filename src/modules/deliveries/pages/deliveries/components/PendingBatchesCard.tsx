import { useQueryClient } from '@tanstack/react-query'
import { CirclePause, Play } from 'lucide-react'
import { toast } from 'sonner'

import { useEventId, useLinksUnavailableReason } from '@/modules/events'
import {
  sendBatchResultSchema,
  SendBatchProgress,
  useInvalidateParticipants,
  useSendBatch,
} from '@/modules/participants'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { countLabel } from '@/shared/utils/count-label'
import { formatShortDateTime } from '@/shared/utils/format-date'

import { batchNeedsLink, batchTypeLabel } from '../../../constants/deliveries.constants'
import { deliveriesKeys } from '../../../constants/deliveries.keys'
import { usePendingBatches } from '../../../hooks/usePendingBatches'
import type { PendingBatch } from '../../../types/deliveries.schemas'
import { deliveriesStyles as styles } from '../deliveries.styles'

interface IPendingBatchesCardProps {
  /** El que ya se maneja en "Envío masivo". */
  excludeId: number | null
  /** Hay un envío masivo en marcha: de a uno. */
  disabled: boolean
}

/** Envíos que quedaron a medias (pausa, pestaña cerrada…), para continuarlos. */
export function PendingBatchesCard({ excludeId, disabled }: IPendingBatchesCardProps) {
  const { data = [] } = usePendingBatches()
  const batches = data.filter(({ id }) => id !== excludeId)
  if (batches.length === 0) return null

  return (
    <Card>
      <CardHeader className={styles.cardHeader}>
        <CardTitle className={styles.cardTitle}>
          <CirclePause /> Envíos sin terminar
        </CardTitle>
        <CardDescription>
          Quedaron a medias en las últimas 24 horas. Al continuar siguen con los que faltan, sin
          repetir los correos que ya salieron.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className={styles.batchList}>
          {batches.map((batch) => (
            <PendingBatchRow key={batch.id} batch={batch} disabled={disabled} />
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

function PendingBatchRow({ batch: item, disabled }: { batch: PendingBatch; disabled: boolean }) {
  const queryClient = useQueryClient()
  const eventId = useEventId()
  const invalidateParticipants = useInvalidateParticipants()
  const label = batchTypeLabel(item.tipo)
  const linksReason = useLinksUnavailableReason()
  const unavailableReason = batchNeedsLink(item.tipo) ? linksReason : null

  const batch = useSendBatch({
    batchId: item.id,
    schema: sendBatchResultSchema,
    onFinish: ({ enviados_exitosos: sent, fallidos: failed, dudosos: uncertain }) => {
      const description = [
        countLabel(sent, 'enviado', 'enviados'),
        countLabel(failed, 'fallido', 'fallidos'),
        uncertain > 0 && `${uncertain} sin confirmar`,
      ]
        .filter(Boolean)
        .join(' · ')
      const notify = failed > 0 || uncertain > 0 ? toast.warning : toast.success
      notify(`${label}: envío terminado`, { description })
      void queryClient.invalidateQueries({ queryKey: deliveriesKeys.pendingBatches(eventId) })
    },
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesKeys.all }),
        invalidateParticipants(),
      ]),
  })

  return (
    <li className={styles.batchItem}>
      <div className={styles.batchHead}>
        <div className={styles.optionText}>
          <span className={styles.optionTitle}>{label}</span>
          <span className={styles.optionHint}>
            {formatShortDateTime(item.creado_en)} · {countLabel(item.pendientes, 'falta', 'faltan')}{' '}
            · {countLabel(item.acumulado.enviados, 'enviado', 'enviados')}
            {item.en_curso > 0 && ` · ${item.en_curso} en camino`}
          </span>
        </div>
        {batch.status === 'idle' && (
          <Button
            variant="outline"
            size="sm"
            onClick={batch.resume}
            disabled={disabled || unavailableReason !== null}
            title={unavailableReason ?? undefined}
            aria-label={`Continuar: ${label}`}
          >
            <Play /> Continuar
          </Button>
        )}
      </div>
      <SendBatchProgress batch={batch} />
    </li>
  )
}
