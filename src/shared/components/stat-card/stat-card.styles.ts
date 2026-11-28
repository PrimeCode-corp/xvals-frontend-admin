import { cn } from '@/shared/utils/cn'

export const statCardStyles = {
  card: cn('gap-0 py-0'),
  content: cn('flex flex-col gap-2.5 px-[18px] py-4 max-[480px]:p-3.5'),
  top: cn('flex items-center justify-between gap-2'),
  label: cn('text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase'),
  value: cn(
    'font-display text-[40px] leading-none font-semibold text-foreground lining-nums tabular-nums max-[480px]:text-2xl',
  ),
  hint: cn('text-xs text-muted-foreground'),
} as const
