import { Globe } from 'lucide-react'
import { useState } from 'react'

import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'

import { WEB_INVITATION_STATUS } from '../../../constants/web-invitation.constants'
import { useChangeWebInvitation } from '../../../hooks/useWebInvitation'
import {
  type QuinceEvent,
  type WebInvitationStatus,
  webInvitationStatusSchema,
} from '../../../types/events.schemas'
import { confirmWebInvitation, describeWebInvitation } from '../../../utils/web-invitation'
import { webInvitationStyles as styles } from '../web-invitation.styles'
import { ConfirmDialog } from './ConfirmDialog'

/** En qué estado está la invitación web y, con permiso, cómo cambiarlo. */
export function WebInvitationStatusCard({ event }: { event: QuinceEvent }) {
  const change = useChangeWebInvitation(event.id)
  const [next, setNext] = useState<WebInvitationStatus | null>(null)
  const current = event.invitacion_web
  const { label, tone } = WEB_INVITATION_STATUS[current]

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Globe /> Estado
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.body}>
        <div className={styles.status}>
          <ToneBadge tone={tone}>{label}</ToneBadge>
          <span>{describeWebInvitation(current, event)}</span>
        </div>
        {event.permisos.gestionar_invitacion_web && (
          <div className={styles.actions}>
            {webInvitationStatusSchema.options
              .filter((status) => status !== current)
              .map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={
                    status === 'publicada'
                      ? 'default'
                      : status === 'retirada'
                        ? 'destructive'
                        : 'outline'
                  }
                  onClick={() => setNext(status)}
                >
                  {WEB_INVITATION_STATUS[status].action}
                </Button>
              ))}
          </div>
        )}
      </CardContent>

      {next && (
        <ConfirmDialog
          {...confirmWebInvitation(next, event)}
          action={WEB_INVITATION_STATUS[next].action}
          destructive={next === 'retirada'}
          isPending={change.isPending}
          onConfirm={() => change.mutate(next, { onSettled: () => setNext(null) })}
          onClose={() => setNext(null)}
        />
      )}
    </Card>
  )
}
