import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { DialogDescription, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog'

import { participantsStyles as styles } from '../participants.styles'

interface IDialogHeadingProps {
  icon: LucideIcon
  title: string
  description?: ReactNode
}

/** Encabezado de los diálogos de la página: ícono en caja, título y subtítulo. */
export function DialogHeading({ icon: Icon, title, description }: IDialogHeadingProps) {
  return (
    <DialogHeader className={styles.dialogHeader}>
      <span className={styles.dialogIcon} aria-hidden="true">
        <Icon />
      </span>
      <div>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </div>
    </DialogHeader>
  )
}
