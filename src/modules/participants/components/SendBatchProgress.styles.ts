import { cn } from '@/shared/utils/cn'

export const sendBatchProgressStyles = {
  root: cn('flex flex-col gap-3'),
  heading: cn('flex items-baseline justify-between gap-3 text-sm'),
  count: cn('font-semibold text-foreground tabular-nums'),
  breakdown: cn('text-[13px] text-muted-foreground tabular-nums'),
  actions: cn('mt-2.5 flex flex-wrap items-center gap-3'),
  countdown: cn('tabular-nums'),
} as const
