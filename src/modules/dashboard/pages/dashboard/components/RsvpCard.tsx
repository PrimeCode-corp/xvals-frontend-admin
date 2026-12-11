import { Inbox, PieChart } from 'lucide-react'

import type { IParticipantsSummary } from '@/modules/participants'
import { EmptyState } from '@/shared/components/empty-state'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { cn } from '@/shared/utils/cn'
import { countLabel } from '@/shared/utils/count-label'

import { RSVP_SEGMENTS } from '../../../constants/dashboard.constants'
import { percent } from '../../../utils/dashboard-stats'
import { dashboardStyles as styles } from '../dashboard.styles'

/** Pases (titular + extra) según la respuesta de cada invitado. Sin cancelados. */
export function RsvpCard({ summary }: { summary: IParticipantsSummary }) {
  const { totalPasses, counts, passCounts } = summary

  // Segmentos de la barra apilada: cada uno empieza donde termina el anterior (en %).
  const visible = RSVP_SEGMENTS.filter((s) => passCounts[s.key])
  const widthOf = (key: (typeof RSVP_SEGMENTS)[number]['key']) =>
    (passCounts[key] / totalPasses) * 100
  const segments = visible.map((s, i) => ({
    ...s,
    x: visible.slice(0, i).reduce((sum, prev) => sum + widthOf(prev.key), 0),
    width: widthOf(s.key),
  }))

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <PieChart /> Estado de confirmaciones
        </CardTitle>
        <CardDescription>
          Pases (titular + extra) según la respuesta de cada invitado
        </CardDescription>
      </CardHeader>
      <CardContent>
        {totalPasses === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Sin invitados todavía"
            description="Registra participantes para ver el avance de las confirmaciones."
          />
        ) : (
          <>
            <svg
              className={styles.rsvpBar}
              role="img"
              aria-label="Distribución de confirmaciones"
              preserveAspectRatio="none"
            >
              {segments.map((s) => (
                <rect
                  key={s.key}
                  x={`${s.x}%`}
                  width={`${s.width}%`}
                  height="100%"
                  className={styles.rsvpSegments[s.key]}
                >
                  <title>{`${s.label}: ${countLabel(passCounts[s.key], 'pase', 'pases')} (${percent(passCounts[s.key], totalPasses)}%) · ${countLabel(counts[s.key], 'invitado', 'invitados')}`}</title>
                </rect>
              ))}
            </svg>
            <div className={styles.legend}>
              {RSVP_SEGMENTS.map((s) => (
                <div key={s.key} className={styles.legendItem}>
                  <span className={styles.legendLabel}>
                    <span className={cn(styles.swatch, styles.rsvpSwatches[s.key])} />
                    {s.label}
                  </span>
                  <span className={styles.legendValue}>
                    {passCounts[s.key]}
                    <small className={styles.legendPercent}>
                      {percent(passCounts[s.key], totalPasses)}%
                    </small>
                  </span>
                  <span className={styles.legendGuests}>
                    {countLabel(counts[s.key], 'invitado', 'invitados')}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
