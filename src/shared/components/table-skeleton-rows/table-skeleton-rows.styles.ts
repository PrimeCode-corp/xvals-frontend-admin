import { cn } from '@/shared/utils/cn'

export const tableSkeletonRowsStyles = {
  cell: cn('py-4'),
  /** Anchos variados para que las filas no se vean idénticas. */
  widths: [cn('h-3.5 w-1/2'), cn('h-3.5 w-3/5'), cn('h-3.5 w-3/4'), cn('h-3.5 w-5/6')],
} as const
