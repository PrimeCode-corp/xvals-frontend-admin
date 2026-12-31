import { Globe } from 'lucide-react'

import { PageHeader } from '@/shared/components/page-header'

import { useEventId } from '../../hooks/useEventId'
import { useEvent } from '../../hooks/useEvents'
import { CredentialCard } from './components/CredentialCard'
import { WebInvitationStatusCard } from './components/WebInvitationStatusCard'
import { webInvitationStyles as styles } from './web-invitation.styles'

/** La tarjeta de un quinceaños en el sitio de invitaciones: su estado y la credencial que usa. */
export function WebInvitationPage() {
  const { data: event } = useEvent(useEventId())
  if (!event) return null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Globe}
        title="Invitación web"
        description="La página que abren los invitados desde su enlace, y la credencial con la que consulta sus datos."
      />
      <WebInvitationStatusCard event={event} />
      {event.permisos.gestionar_credencial && <CredentialCard event={event} />}
    </section>
  )
}
