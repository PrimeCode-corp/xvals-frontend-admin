import { cn } from '@/shared/utils/cn'

export type CalloutTone = 'info' | 'success' | 'warning' | 'danger'

// Callout del original: texto en el color normal; solo el ícono lleva el tono.
export const calloutStyles = {
  base: cn(
    'gap-x-3 rounded-xl px-3.5 py-3 text-[13px] text-body [&_strong]:text-foreground *:[svg]:size-[18px]! *:[svg]:translate-y-px',
  ),
  tones: {
    info: cn('border-info-border bg-info-bg *:[svg]:text-info!'),
    success: cn('border-success-border bg-success-bg *:[svg]:text-success!'),
    warning: cn('border-warning-border bg-warning-bg *:[svg]:text-warning!'),
    danger: cn('border-danger-border bg-danger-bg *:[svg]:text-destructive!'),
  } satisfies Record<CalloutTone, string>,
  title: cn('mb-0.5 font-semibold text-foreground'),
  description: cn('text-[13px] text-body'),
} as const
