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

import { RSVP_SEGMENTS } from '../../../constants/dashboard.constants'
import { percent } from '../../../utils/dashboard-stats'
import { dashboardStyles as styles } from '../dashboard.styles'

/** Distribución de invitados según su respuesta. */
export function RsvpCard({ summary }: { summary: IParticipantsSummary }) {
  const { total, counts } = summary

  // Segmentos de la barra apilada: cada uno empieza donde termina el anterior (en %).
  const visible = RSVP_SEGMENTS.filter((s) => counts[s.key])
  const widthOf = (key: (typeof RSVP_SEGMENTS)[number]['key']) => (counts[key] / total) * 100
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
        <CardDescription>Distribución de invitados según su respuesta</CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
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
                  <title>{`${s.label}: ${counts[s.key]} (${percent(counts[s.key], total)}%)`}</title>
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
                    {counts[s.key]}
                    <small className={styles.legendPercent}>{percent(counts[s.key], total)}%</small>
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
