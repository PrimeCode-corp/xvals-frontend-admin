import { Plug } from 'lucide-react'

import { PageHeader } from '@/shared/components/page-header'

import { MailtrapHelpCard, WabaHelpCard } from './components/IntegrationsHelpCards'
import { MailtrapConfigCard } from './components/MailtrapConfigCard'
import { WabaConfigCard } from './components/WabaConfigCard'
import { integrationsStyles as styles } from './integrations.styles'

export function IntegrationsPage() {
  return (
    <section className={styles.page}>
      <PageHeader
        icon={Plug}
        title="Integraciones"
        description="Credenciales de WhatsApp Business (Meta Cloud API v21.0) y de correo electrónico (Mailtrap)."
      />

      <div className={styles.row}>
        <WabaConfigCard />
        <WabaHelpCard />
      </div>

      <div className={styles.row}>
        <MailtrapConfigCard />
        <MailtrapHelpCard />
      </div>
    </section>
  )
}
