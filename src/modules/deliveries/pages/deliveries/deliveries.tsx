import { Send } from 'lucide-react'

import { usePermissions } from '@/modules/security'
import { PageHeader } from '@/shared/components/page-header'

import { DeliveryHistoryCard } from './components/DeliveryHistoryCard'
import { MassSendCard } from './components/MassSendCard'
import { deliveriesStyles as styles } from './deliveries.styles'

export function DeliveriesPage() {
  // Cliente: solo el historial (sin envío masivo)
  const canSend = usePermissions().can('deliveries.send')

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Send}
        title="Envíos"
        description={
          canSend
            ? 'Lanza envíos masivos por WhatsApp o correo y audita cada mensaje emitido.'
            : 'Revisa cada invitación enviada por WhatsApp o correo y su estado.'
        }
      />
      {canSend && <MassSendCard />}
      <DeliveryHistoryCard />
    </section>
  )
}
