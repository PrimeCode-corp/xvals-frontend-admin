import { Unlink } from 'lucide-react'
import { Link } from 'react-router'

import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'

import { EVENTS_ROUTES } from '../../constants/events.routes'
import { useEventId } from '../../hooks/useEventId'
import { useEvent } from '../../hooks/useEvents'
import { eventPath } from '../../utils/event-path'
import { linksUnavailableReason } from '../../utils/web-invitation'
import { linksUnavailableNoticeStyles as styles } from './links-unavailable-notice.styles'

/**
 * Aviso donde se invita: por qué no se puede en este evento y quién lo resuelve. A quien puede
 * publicar la invitación web lo lleva a su sección.
 */
export function LinksUnavailableNotice() {
  const { data: event } = useEvent(useEventId())
  const reason = event ? linksUnavailableReason(event) : null
  if (!event || !reason) return null

  const canPublish = event.permisos.gestionar_invitacion_web

  return (
    <Callout tone="warning" icon={Unlink} title={reason}>
      Mientras tanto no se puede invitar, pedir datos ni avisar de cambios a los invitados, porque
      su enlace no abriría. {!canPublish && 'La activa el equipo de XVals.'}
      {canPublish && (
        <div className={styles.action}>
          <Button
            variant="outline"
            size="sm"
            className={styles.link}
            nativeButton={false}
            render={<Link to={eventPath(event.id, EVENTS_ROUTES.WEB_INVITATION)} />}
          >
            Ir a Invitación web
          </Button>
        </div>
      )}
    </Callout>
  )
}
