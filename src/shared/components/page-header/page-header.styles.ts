import { cn } from '@/shared/utils/cn'

export const pageHeaderStyles = {
  root: cn('flex flex-wrap items-start justify-between gap-4'),
  main: cn('flex min-w-0 items-start gap-3.5'),
  icon: cn(
    'grid size-11 shrink-0 place-items-center rounded-2xl border border-primary-100 bg-accent text-primary [&_svg]:size-[22px]',
  ),
  title: cn('font-display text-[34px] leading-[1.05] font-semibold text-foreground'),
  description: cn('mt-1.5 max-w-[70ch] text-[14.5px] text-muted-foreground'),
  actions: cn('flex flex-wrap items-center gap-2'),
} as const
