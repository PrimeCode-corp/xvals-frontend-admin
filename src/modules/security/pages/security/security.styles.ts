import { cn } from '@/shared/utils/cn'

export const securityStyles = {
  page: cn('flex flex-col gap-5'),
  grid: cn('grid items-start gap-5 xl:grid-cols-2'),
  /** La lista de sesiones ocupa todo el ancho. */
  wide: cn('xl:col-span-2'),
  loading: cn('flex items-center gap-2 text-muted-foreground'),
  tabs: cn('flex flex-col gap-5'),
} as const

/** Piezas comunes de las tarjetas de la página. */
export const securityCardStyles = {
  header: cn('border-b pb-4'),
  content: cn('flex flex-col gap-5'),
  form: cn('flex flex-col gap-5'),
  row: cn('grid gap-5 sm:grid-cols-2'),
  actions: cn('flex flex-wrap items-center justify-end gap-2.5'),
  hint: cn('text-[13px] text-muted-foreground'),
  userEvent: cn('mt-1 block text-xs text-muted-foreground'),
  strong: cn('font-medium text-foreground'),
  // Datos de solo lectura
  facts: cn('grid gap-x-6 gap-y-3 sm:grid-cols-2'),
  fact: cn('flex min-w-0 flex-col gap-0.5'),
  factLabel: cn('text-[12.5px] text-muted-foreground'),
  factValue: cn('truncate font-medium text-foreground'),
  // Estado de la verificación en dos pasos
  status: cn('flex flex-wrap items-center gap-2'),
  // Sesiones
  sessions: cn('flex flex-col divide-y'),
  session: cn('flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0'),
  sessionIcon: cn(
    'grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary [&_svg]:size-5',
  ),
  sessionMain: cn('flex min-w-0 flex-1 flex-col gap-0.5'),
  sessionTitle: cn('flex flex-wrap items-center gap-2 font-medium text-foreground'),
  sessionMeta: cn('flex flex-wrap gap-x-3 gap-y-0.5 text-[12.5px] text-muted-foreground'),
  dialogForm: cn('flex flex-col gap-4'),
  // Usuarios
  userName: cn('flex items-center gap-2 font-medium text-foreground'),
  mono: cn('font-mono text-[13px]'),
  actionsCell: cn('text-right'),
} as const
