import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/), con las medidas del panel original.
export const dashboardStyles = {
  page: cn('flex flex-col gap-5'),
  stats: cn('grid grid-cols-2 gap-4 max-[480px]:gap-2.5 min-[1100px]:grid-cols-4'),
  // `grid-cols-1` pone el mínimo de la columna en 0: sin él, un texto largo que no parte ensancha la página
  grid: cn(
    'grid grid-cols-1 items-start gap-5 min-[1100px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]',
  ),
  stack: cn('flex flex-col gap-4'),
  // Confirmaciones
  rsvpBar: cn('h-3.5 w-full overflow-hidden rounded-[4px] bg-muted'),
  rsvpSegments: {
    confirmado: cn('fill-success-solid'),
    pendiente: cn('fill-warning-solid'),
    rechazado: cn('fill-danger-solid'),
  },
  rsvpSwatches: {
    confirmado: cn('bg-success-solid'),
    pendiente: cn('bg-warning-solid'),
    rechazado: cn('bg-danger-solid'),
  },
  legend: cn('mt-4 grid grid-cols-3 gap-3'),
  legendItem: cn('flex flex-col gap-1 rounded-xl border bg-surface-2 p-3'),
  legendLabel: cn('flex items-center gap-2 text-[13px] font-medium text-body'),
  swatch: cn('size-2.5 shrink-0 rounded-[3px]'),
  legendValue: cn(
    'font-display text-[30px] leading-tight font-semibold text-foreground lining-nums tabular-nums',
  ),
  legendPercent: cn('ml-1 font-sans text-xs font-medium text-muted-foreground'),
  legendGuests: cn('text-xs text-muted-foreground'),
  // Canales
  channelBlock: cn('not-first:mt-[18px]'),
  channelHeading: cn('flex items-center gap-2.5'),
  channelTitle: cn('text-sm font-semibold text-foreground'),
  channelNote: cn('text-xs text-muted-foreground'),
  channelStats: cn('mt-2.5 grid grid-cols-3 gap-2'),
  channelStat: cn('rounded-lg border bg-surface-2 px-3 py-2.5'),
  channelStatLabel: cn('block text-xs text-muted-foreground'),
  channelStatValue: cn(
    'font-display text-[26px] leading-tight font-semibold text-foreground lining-nums tabular-nums',
  ),
  // Listas
  list: cn('flex flex-col'),
  listItem: cn(
    'flex items-center gap-3 border-b border-muted py-3 first:pt-0 last:border-b-0 last:pb-0',
  ),
  listMain: cn('min-w-0 flex-1'),
  listTitle: cn('truncate font-semibold text-foreground'),
  listSub: cn('mt-px truncate text-xs text-muted-foreground'),
  muted: cn('text-muted-foreground'),
  // Accesos rápidos
  quickActions: cn('grid grid-cols-2 gap-2.5'),
  quickAction: cn(
    'flex items-center gap-2.5 rounded-xl border bg-card p-3 text-left text-[13px] font-medium text-foreground transition-[border-color,box-shadow] hover:border-primary-200 hover:shadow-sm [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:text-primary',
  ),
} as const
