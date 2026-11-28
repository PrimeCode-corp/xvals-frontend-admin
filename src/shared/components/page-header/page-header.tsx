import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { pageHeaderStyles as styles } from './page-header.styles'

interface IPageHeaderProps {
  icon?: LucideIcon
  title: string
  description?: string
  actions?: ReactNode
}

/** Encabezado de página: ícono, título, descripción y acciones. */
export function PageHeader({ icon: Icon, title, description, actions }: IPageHeaderProps) {
  return (
    <header className={styles.root}>
      <div className={styles.main}>
        {Icon && (
          <div className={styles.icon} aria-hidden="true">
            <Icon strokeWidth={1.9} />
          </div>
        )}
        <div>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}
