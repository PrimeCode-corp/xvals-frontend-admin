import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Badge } from '@/shared/components/ui/badge'
import type { Tone } from '@/shared/types/tone'
import { cn } from '@/shared/utils/cn'

import { toneBadgeStyles as styles } from './tone-badge.styles'

interface IToneBadgeProps {
  tone?: Tone
  icon?: LucideIcon
  size?: 'default' | 'sm'
  title?: string
  children: ReactNode
}

/** Badge con tono semántico e ícono opcional. */
export function ToneBadge({
  tone = 'neutral',
  icon: Icon,
  size = 'default',
  title,
  children,
}: IToneBadgeProps) {
  return (
    <Badge
      variant="outline"
      title={title}
      className={cn(styles.base, styles.tones[tone], size === 'sm' && styles.sm)}
    >
      {Icon && <Icon data-icon="inline-start" strokeWidth={2.4} />}
      {children}
    </Badge>
  )
}
