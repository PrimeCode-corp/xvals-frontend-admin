import { cn } from '@/shared/utils/cn'

export const emptyStateStyles = {
  root: cn('gap-1.5 px-6 py-12'),
  media: cn('mb-2 size-[52px] rounded-[14px] bg-muted text-muted-foreground [&_svg]:size-6!'),
  title: cn('font-display text-[22px] font-semibold text-foreground'),
  description: cn('max-w-[42ch] text-[13px] text-muted-foreground'),
  content: cn('mt-3'),
} as const
