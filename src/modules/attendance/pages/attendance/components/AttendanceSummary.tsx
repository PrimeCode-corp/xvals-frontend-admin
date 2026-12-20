import { Card } from '@/shared/components/ui/card'
import { Progress } from '@/shared/components/ui/progress'
import { countLabel } from '@/shared/utils/count-label'

import type { AttendanceSummary as Summary } from '../../../types/attendance.schemas'
import { attendanceStyles as styles } from '../attendance.styles'

interface IMeterCardProps {
  label: string
  value: number
  total: number
  hint: string
}

function MeterCard({ label, value, total, hint }: IMeterCardProps) {
  return (
    <Card className={styles.summaryCard}>
      <span className={styles.summaryLabel}>{label}</span>
      <p className={styles.summaryValue}>
        {value} <span className={styles.summaryTotal}>de {total}</span>
      </p>
      <Progress
        className={styles.meter}
        value={Math.min(value, total)}
        max={Math.max(total, 1)}
        aria-label={`${label}: ${value} de ${total}`}
      />
      <span className={styles.summaryHint}>{hint}</span>
    </Card>
  )
}

/** Cuántos entraron: en invitados y en personas (el invitado + sus pases extra). */
export function AttendanceSummary({ summary }: { summary: Summary }) {
  const awaited = Math.max(summary.invitados - summary.invitados_ingresados, 0)

  return (
    <div className={styles.summary}>
      <MeterCard
        label="Invitados que ingresaron"
        value={summary.invitados_ingresados}
        total={summary.invitados}
        hint={
          awaited === 0 && summary.invitados > 0
            ? 'Ya llegaron todos los confirmados'
            : `${countLabel(awaited, 'confirmado', 'confirmados')} por llegar`
        }
      />
      <MeterCard
        label="Personas en el evento"
        value={summary.personas_ingresadas}
        total={summary.personas}
        hint="Cada invitado y sus pases extra"
      />
    </div>
  )
}
