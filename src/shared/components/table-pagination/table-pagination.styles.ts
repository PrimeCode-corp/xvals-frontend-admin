import { cn } from '@/shared/utils/cn'

export const tablePaginationStyles = {
  root: cn(
    'flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-[13px] text-muted-foreground',
  ),
  strong: cn('font-semibold text-foreground'),
  pages: cn('flex items-center gap-1'),
  gap: cn('px-1 text-faint'),
  arrow: cn('text-muted-foreground'),
  page: cn('h-8 min-w-8 px-2 text-[13px] text-body tabular-nums'),
  pageActive: cn('border-primary-200 bg-accent text-primary hover:bg-accent'),
} as const
