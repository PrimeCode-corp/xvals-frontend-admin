import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/components/ui/empty'

import { emptyStateStyles as styles } from './empty-state.styles'

interface IEmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}

/** Estado vacío con ícono, título, descripción y acción opcional. */
export function EmptyState({ icon: Icon, title, description, action }: IEmptyStateProps) {
  return (
    <Empty className={styles.root}>
      <EmptyHeader>
        {Icon && (
          <EmptyMedia variant="icon" className={styles.media}>
            <Icon />
          </EmptyMedia>
        )}
        <EmptyTitle className={styles.title}>{title}</EmptyTitle>
        {description && (
          <EmptyDescription className={styles.description}>{description}</EmptyDescription>
        )}
      </EmptyHeader>
      {action && <EmptyContent className={styles.content}>{action}</EmptyContent>}
    </Empty>
  )
}
