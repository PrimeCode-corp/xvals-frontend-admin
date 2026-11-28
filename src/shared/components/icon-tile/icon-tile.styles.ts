import type { Tone } from '@/shared/types/tone'
import { cn } from '@/shared/utils/cn'

export const iconTileStyles = {
  base: cn('grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4'),
  tones: {
    neutral: cn('bg-muted text-body'),
    primary: cn('bg-accent text-primary'),
    accent: cn('bg-oro-50 text-oro'),
    success: cn('bg-success-bg text-success'),
    warning: cn('bg-warning-bg text-warning'),
    danger: cn('bg-danger-bg text-destructive'),
    info: cn('bg-info-bg text-info'),
    whatsapp: cn('bg-whatsapp-bg text-whatsapp'),
  } satisfies Record<Tone, string>,
} as const
