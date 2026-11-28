import { Clock } from 'lucide-react'

import { type Participant, ParticipantStatusBadge } from '@/modules/participants'
import { InitialsAvatar } from '@/shared/components/initials-avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { formatRelative } from '@/shared/utils/format-date'

import { latestResponses } from '../../../utils/dashboard-stats'
import { dashboardStyles as styles } from '../dashboard.styles'

export function LatestResponsesCard({ participants }: { participants: Participant[] }) {
  const latest = latestResponses(participants)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Clock /> Últimas respuestas
        </CardTitle>
      </CardHeader>
      <CardContent>
        {latest.length === 0 ? (
          <p className={styles.muted}>Todavía nadie ha respondido su invitación.</p>
        ) : (
          <div className={styles.list}>
            {latest.map((p) => (
              <div key={p.id} className={styles.listItem}>
                <InitialsAvatar name={p.nombre_completo} />
                <div className={styles.listMain}>
                  <div className={styles.listTitle}>{p.nombre_completo}</div>
                  <div className={styles.listSub}>
                    {formatRelative(p.respondido_en)}
                    {p.estado === 'confirmado' ? ` · ${p.pases_confirmados ?? 0} pase(s)` : ''}
                  </div>
                </div>
                <ParticipantStatusBadge status={p.estado} size="sm" />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
