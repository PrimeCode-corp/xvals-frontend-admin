import type { LucideIcon } from 'lucide-react'

import type { Tone } from '@/shared/types/tone'
import { cn } from '@/shared/utils/cn'

import { iconTileStyles as styles } from './icon-tile.styles'

interface IIconTileProps {
  icon: LucideIcon
  tone?: Tone
  className?: string
}

/** Ícono dentro de un cuadrado de color suave. */
export function IconTile({ icon: Icon, tone = 'neutral', className }: IIconTileProps) {
  return (
    <span className={cn(styles.base, styles.tones[tone], className)} aria-hidden="true">
      <Icon />
    </span>
  )
}
