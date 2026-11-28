import { cn } from '@/shared/utils/cn'

// Control segmentado del original: píldora con fondo crema y opción activa en blanco.
export const segmentedControlStyles = {
  root: cn('max-w-full overflow-x-auto rounded-full border bg-muted p-[3px]'),
  item: cn(
    'group/segment h-[30px] gap-1.5 rounded-full px-3 text-[13px] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm',
  ),
  count: cn(
    'text-[11px] font-semibold text-faint tabular-nums group-aria-pressed/segment:text-primary',
  ),
} as const
