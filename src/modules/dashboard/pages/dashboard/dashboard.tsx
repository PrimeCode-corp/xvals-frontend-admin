import { LayoutDashboard, Percent, Ticket, UserCheck, UserPlus, Users } from 'lucide-react'
import { Link } from 'react-router'

import {
  activeParticipants,
  PARTICIPANTS_ROUTES,
  summarizeParticipants,
  useParticipants,
} from '@/modules/participants'
import { usePermissions } from '@/modules/security'
import { useEventInfo } from '@/modules/settings'
import { useSystemStatus } from '@/modules/system'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'
import { Button } from '@/shared/components/ui/button'

import { percent } from '../../utils/dashboard-stats'
import { ChannelsCard } from './components/ChannelsCard'
import { LatestResponsesCard } from './components/LatestResponsesCard'
import { QuickActionsCard } from './components/QuickActionsCard'
import { RsvpCard } from './components/RsvpCard'
import { SystemStatusCard } from './components/SystemStatusCard'
import { dashboardStyles as styles } from './dashboard.styles'

export function DashboardPage() {
  const { data: participants = [], isPending } = useParticipants()
  const { data: status, apiOnline } = useSystemStatus()
  const { can } = usePermissions()
  const canManageGuests = can('participants.write')
  const { firstName } = useEventInfo()

  const summary = summarizeParticipants(participants)
  const answered = summary.counts.confirmado + summary.counts.rechazado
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
          <Button nativeButton={false} render={<Link to={PARTICIPANTS_ROUTES.LIST} />}>
            {canManageGuests ? <UserPlus /> : <Users />}
            {canManageGuests ? 'Gestionar invitados' : 'Ver invitados'}
          </Button>
        }
      />

      <div className={styles.stats}>
        <StatCard
          icon={Users}
          label="Invitados"
          value={value(summary.total)}
          hint={`${summary.totalPasses} pases asignados`}
          tone="primary"
        />
        <StatCard
          icon={UserCheck}
          label="Pases confirmados"
          value={value(summary.confirmedPasses)}
          hint={`${percent(summary.confirmedPasses, summary.totalPasses)}% de los pases asignados`}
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
          icon={Ticket}
          label="Pendientes"
          value={value(summary.counts.pendiente)}
          hint="Aún sin responder"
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
