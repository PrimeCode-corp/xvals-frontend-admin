import { Send } from 'lucide-react'

import { LinksUnavailableNotice, useEventPermissions } from '@/modules/events'
import { PageHeader } from '@/shared/components/page-header'

import { useMassSend } from '../../hooks/useMassSend'
import { DeliveryHistoryCard } from './components/DeliveryHistoryCard'
import { MassSendCard } from './components/MassSendCard'
import { PendingBatchesCard } from './components/PendingBatchesCard'
import { deliveriesStyles as styles } from './deliveries.styles'

export function DeliveriesPage() {
  // Cliente: solo el historial (sin envío masivo)
  const canSend = useEventPermissions().can('deliveries.send')

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Send}
        title="Envíos"
        description={
          canSend
            ? 'Lanza envíos masivos por correo y audita cada mensaje emitido.'
            : 'Revisa cada invitación enviada y su estado.'
        }
      />
      {canSend && <LinksUnavailableNotice />}
      {canSend && <SendSection />}
      <DeliveryHistoryCard />
    </section>
  )
}

/** El envío masivo y los que quedaron a medias: el que está en marcha no se ofrece dos veces. */
function SendSection() {
  const massSend = useMassSend()

  return (
    <>
      <PendingBatchesCard
        excludeId={massSend.batch.result?.lote ?? null}
        disabled={massSend.batch.status === 'running'}
      />
      <MassSendCard massSend={massSend} />
    </>
  )
}
