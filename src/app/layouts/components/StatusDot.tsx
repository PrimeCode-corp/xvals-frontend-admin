import { cn } from '@/shared/utils/cn'

import { statusDotStyles as styles } from '../MainLayout.styles'

export type StatusLevel = 'ok' | 'warn' | 'off'

/** Punto de color del estado de un servicio. */
export function StatusDot({ level }: { level: StatusLevel }) {
  return <span className={cn(styles.base, styles[level])} aria-hidden="true" />
}
