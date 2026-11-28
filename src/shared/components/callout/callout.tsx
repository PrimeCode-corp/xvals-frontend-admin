import { CircleAlert, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { cn } from '@/shared/utils/cn'

import { type CalloutTone, calloutStyles as styles } from './callout.styles'

interface ICalloutProps {
  tone?: CalloutTone
  icon?: LucideIcon
  title?: ReactNode
  children?: ReactNode
}

/** Aviso destacado con tono semántico. */
export function Callout({
  tone = 'info',
  icon: Icon = CircleAlert,
  title,
  children,
}: ICalloutProps) {
  return (
    <Alert className={cn(styles.base, styles.tones[tone])}>
      <Icon />
      {title && <AlertTitle className={styles.title}>{title}</AlertTitle>}
      {children && <AlertDescription className={styles.description}>{children}</AlertDescription>}
    </Alert>
  )
}
