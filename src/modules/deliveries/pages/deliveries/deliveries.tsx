import { Send } from 'lucide-react'

import { PageHeader } from '@/shared/components/page-header'

import { DeliveryHistoryCard } from './components/DeliveryHistoryCard'
import { MassSendCard } from './components/MassSendCard'
import { deliveriesStyles as styles } from './deliveries.styles'

export function DeliveriesPage() {
  return (
    <section className={styles.page}>
      <PageHeader
        icon={Send}
        title="Envíos"
        description="Lanza envíos masivos por WhatsApp o correo y audita cada mensaje emitido."
      />
      <MassSendCard />
      <DeliveryHistoryCard />
    </section>
  )
}
