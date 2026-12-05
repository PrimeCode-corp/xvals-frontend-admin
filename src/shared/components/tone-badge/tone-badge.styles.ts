import type { Tone } from '@/shared/types/tone'
import { cn } from '@/shared/utils/cn'

// Badge del original: píldora de 24px con borde (20px en tamaño sm).
export const toneBadgeStyles = {
  base: cn(
    'h-6 gap-[5px] rounded-full border px-[9px] text-xs leading-none font-medium [&>svg]:size-[13px]!',
  ),
  sm: cn('h-5 px-[7px] text-[11px] [&>svg]:size-[11px]!'),
  // Círculo con solo el ícono (mismo alto que la píldora)
  iconOnly: {
    default: cn('w-6 px-0'),
    sm: cn('w-5 px-0'),
  },
  srOnly: cn('sr-only'),
  tones: {
    neutral: cn('border-border bg-surface-2 text-body'),
    primary: cn('border-primary-200 bg-accent text-primary'),
    accent: cn('border-warning-border bg-oro-50 text-oro'),
    success: cn('border-success-border bg-success-bg text-success'),
    warning: cn('border-warning-border bg-warning-bg text-warning'),
    danger: cn('border-danger-border bg-danger-bg text-destructive'),
    info: cn('border-info-border bg-info-bg text-info'),
    whatsapp: cn('border-success-border bg-whatsapp-bg text-whatsapp'),
  } satisfies Record<Tone, string>,
} as const
