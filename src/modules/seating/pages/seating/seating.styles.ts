import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/).
export const seatingStyles = {
  page: cn('flex flex-col gap-5'),
  stats: cn('grid grid-cols-2 gap-4 max-[480px]:gap-2.5 min-[1100px]:grid-cols-4'),
  calloutAction: cn('mt-2.5'),
  grid: cn('grid items-start gap-4 min-[1300px]:grid-cols-3 sm:grid-cols-2'),
  // Tarjeta de una mesa
  card: cn('gap-0 py-0'),
  head: cn('flex items-start gap-3 px-[18px] pt-4'),
  headText: cn('min-w-0 flex-1'),
  title: cn(
    'font-display text-[26px] leading-none font-semibold text-foreground lining-nums tabular-nums',
  ),
  name: cn('mt-1 truncate text-[13px] text-muted-foreground'),
  headEnd: cn('flex shrink-0 items-center gap-1'),
  occupancy: cn('flex flex-col gap-2 px-[18px] pt-3.5 pb-4'),
  occupancyLine: cn(
    'flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[13px] text-muted-foreground tabular-nums',
  ),
  occupancyValue: cn('font-semibold text-foreground'),
  // La barra pasa a verde cuando la mesa está completa
  meter: cn(
    'gap-0 data-[full=true]:[&_[data-slot=progress-indicator]]:bg-success-solid [&_[data-slot=progress-track]]:h-1.5',
  ),
  guests: cn('flex flex-col border-t'),
  guest: cn(
    'flex min-h-10 items-center gap-2 border-b border-muted px-[18px] py-1.5 last:border-b-0',
  ),
  guestName: cn('min-w-0 flex-1 truncate text-[13.5px] font-medium text-foreground'),
  // Ya no viene: su nombre se atenúa (el estado va en su etiqueta)
  guestNameOff: cn('text-muted-foreground line-through decoration-faint'),
  removeButton: cn('text-muted-foreground hover:bg-danger-bg hover:text-destructive'),
  emptySeats: cn('border-t px-[18px] py-4 text-[13px] text-muted-foreground'),
  footer: cn('flex border-t px-[18px] py-3'),
  footerButton: cn('w-full'),
  // Invitados sin mesa
  unseatedCard: cn('gap-0 py-0'),
  unseatedHead: cn('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-[18px] py-4'),
  unseatedTitle: cn('font-display text-[21px] leading-tight font-semibold text-foreground'),
  unseatedHint: cn('text-[13px] text-muted-foreground'),
  unseatedList: cn(
    'grid max-h-[320px] gap-x-6 overflow-y-auto border-t px-[18px] py-2 min-[1300px]:grid-cols-3 sm:grid-cols-2',
  ),
  unseatedItem: cn('flex min-h-9 items-center gap-2 border-b border-muted py-1.5'),
  // Esqueleto de carga
  skeletonCard: cn('h-[230px] rounded-xl'),
  // Diálogos
  dialogForm: cn('flex flex-col gap-4'),
  formRow: cn('grid gap-4 sm:grid-cols-2'),
  fieldHint: cn('text-[12.5px] text-muted-foreground'),
  dialogWide: cn('sm:max-w-[560px]'),
  assignToolbar: cn('flex flex-col gap-2.5'),
  assignToggle: cn('flex cursor-pointer items-center gap-2.5 text-[13.5px] text-foreground'),
  candidates: cn('flex max-h-[45vh] min-h-[120px] flex-col overflow-y-auto rounded-lg border'),
  candidate: cn(
    'flex min-h-11 cursor-pointer items-center gap-3 border-b border-muted px-3 py-2 last:border-b-0 has-data-checked:bg-accent has-data-disabled:cursor-not-allowed has-data-disabled:opacity-55',
  ),
  candidateText: cn('flex min-w-0 flex-1 flex-col'),
  candidateName: cn('truncate text-[13.5px] font-medium text-foreground'),
  candidateFrom: cn('shrink-0 text-xs text-muted-foreground'),
  candidatesEmpty: cn('m-auto px-4 py-6 text-center text-[13px] text-muted-foreground'),
  assignSummary: cn(
    'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-muted-foreground tabular-nums',
  ),
  assignSummaryStrong: cn('font-semibold text-foreground'),
  srOnly: cn('sr-only'),
} as const
