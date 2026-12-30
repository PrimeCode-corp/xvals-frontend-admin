import { Clock, LayoutDashboard, Percent, Ticket, UserCheck, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router'

import { useEventHref, useEventPermissions } from '@/modules/events'
import {
  activeParticipants,
  PARTICIPANTS_ROUTES,
  summarizeParticipants,
  useParticipants,
} from '@/modules/participants'
import { useEventInfo } from '@/modules/settings'
import { useSystemStatus } from '@/modules/system'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'
import { Button } from '@/shared/components/ui/button'
import { countLabel } from '@/shared/utils/count-label'

import { extraPasses, percent } from '../../utils/dashboard-stats'
import { ChannelsCard } from './components/ChannelsCard'
import { LatestResponsesCard } from './components/LatestResponsesCard'
import { QuickActionsCard } from './components/QuickActionsCard'
import { RsvpCard } from './components/RsvpCard'
import { SystemStatusCard } from './components/SystemStatusCard'
import { dashboardStyles as styles } from './dashboard.styles'

export function DashboardPage() {
  const { data: participants = [], isPending } = useParticipants()
  const { data: status, apiOnline } = useSystemStatus()
  const { can } = useEventPermissions()
  const canManageGuests = can('participants.write')
  const { firstName } = useEventInfo()
  const href = useEventHref()

  const summary = summarizeParticipants(participants)
  const { counts, passCounts, totalPasses } = summary
  const answered = counts.confirmado + counts.rechazado
  const guestsLabel = (n: number) => countLabel(n, 'invitado', 'invitados')
  const extraLabel = (passes: number, guests: number) =>
    countLabel(extraPasses(passes, guests), 'pase extra', 'pases extra')
  const value = (n: number | string) => (isPending ? '—' : n)

  return (
    <section className={styles.page}>
      <PageHeader
        icon={LayoutDashboard}
        title="Resumen del evento"
        description={`Estado de confirmaciones, envíos y servicios para ${
          firstName ? `los XV de ${firstName}` : 'el evento'
        }.`}
        actions={
          <Button nativeButton={false} render={<Link to={href(PARTICIPANTS_ROUTES.LIST)} />}>
            {canManageGuests ? <UserPlus /> : <Users />}
            {canManageGuests ? 'Gestionar invitados' : 'Ver invitados'}
          </Button>
        }
      />

      <div className={styles.stats}>
        <StatCard
          icon={Ticket}
          label="Pases totales"
          value={value(totalPasses)}
          hint={`${guestsLabel(summary.total)} · ${extraLabel(totalPasses, summary.total)}`}
          tone="primary"
        />
        <StatCard
          icon={UserCheck}
          label="Confirmados"
          value={value(passCounts.confirmado)}
          hint={`${guestsLabel(counts.confirmado)} · ${extraLabel(passCounts.confirmado, counts.confirmado)} · ${percent(passCounts.confirmado, totalPasses)}% del total`}
          tone="success"
        />
        <StatCard
          icon={Percent}
          label="Tasa de respuesta"
          value={value(`${percent(answered, summary.total)}%`)}
          hint={`${answered} de ${summary.total} respondieron`}
          tone="accent"
        />
        <StatCard
          icon={Clock}
          label="Pendientes"
          value={value(passCounts.pendiente)}
          hint={`${guestsLabel(counts.pendiente)} sin responder · ${extraLabel(passCounts.pendiente, counts.pendiente)}`}
          tone="warning"
        />
      </div>

      <div className={styles.grid}>
        <div className={styles.stack}>
          <RsvpCard summary={summary} />
          <ChannelsCard participants={activeParticipants(participants)} />
        </div>
        <div className={styles.stack}>
          <SystemStatusCard
            status={status}
            apiOnline={apiOnline}
            detailed={can('system.details')}
          />
          <LatestResponsesCard participants={participants} />
          <QuickActionsCard />
        </div>
      </div>
    </section>
  )
}
