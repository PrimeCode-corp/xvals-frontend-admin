import { cn } from '@/shared/utils/cn'

export const appErrorBoundaryStyles = {
  fallback: cn('mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center'),
  title: cn('text-xl font-semibold'),
  message: cn('text-sm text-muted-foreground'),
} as const
