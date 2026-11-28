import { Skeleton } from '@/shared/components/ui/skeleton'
import { TableCell, TableRow } from '@/shared/components/ui/table'

import { tableSkeletonRowsStyles as styles } from './table-skeleton-rows.styles'

interface ITableSkeletonRowsProps {
  rows?: number
  cols?: number
}

/** Filas esqueleto mientras carga una tabla. */
export function TableSkeletonRows({ rows = 5, cols = 5 }: ITableSkeletonRowsProps) {
  return Array.from({ length: rows }, (_, r) => (
    <TableRow key={r}>
      {Array.from({ length: cols }, (_, c) => (
        <TableCell key={c} className={styles.cell}>
          <Skeleton className={styles.widths[(r + c) % styles.widths.length]} />
        </TableCell>
      ))}
    </TableRow>
  ))
}
