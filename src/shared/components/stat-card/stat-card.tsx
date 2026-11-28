import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { IconTile } from '@/shared/components/icon-tile'
import { Card } from '@/shared/components/ui/card'
import type { Tone } from '@/shared/types/tone'

import { statCardStyles as styles } from './stat-card.styles'

interface IStatCardProps {
  icon?: LucideIcon
  label: string
  value: ReactNode
  hint?: ReactNode
  tone?: Tone
}

/** Tarjeta de KPI. */
export function StatCard({ icon, label, value, hint, tone = 'primary' }: IStatCardProps) {
  return (
    <Card className={styles.card}>
      <div className={styles.content}>
        <div className={styles.top}>
          <span className={styles.label}>{label}</span>
          {icon && <IconTile icon={icon} tone={tone} />}
        </div>
        <span className={styles.value}>{value}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </div>
    </Card>
  )
}
