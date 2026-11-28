import { cn } from '@/shared/utils/cn'

// Sin layout: la página se centra sola.
export const loginStyles = {
  page: cn('mx-auto flex max-w-sm flex-col gap-6 px-4 py-12'),
  header: cn('flex flex-col gap-1.5'),
  title: cn('text-3xl font-bold tracking-tight'),
  subtitle: cn('text-sm text-muted-foreground'),
  code: cn('rounded bg-card/70 px-1 py-0.5 font-mono text-xs font-semibold'),
} as const
