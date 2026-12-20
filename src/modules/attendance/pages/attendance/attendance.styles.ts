import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/). Pensada para usarse de pie, en la
// puerta, desde un celular o una tablet: filas altas y botones grandes.
export const attendanceStyles = {
  page: cn('flex flex-col gap-5'),
  calloutAction: cn('mt-2.5'),
  // Resumen: cuántos entraron
  summary: cn('grid grid-cols-2 gap-4 max-[480px]:gap-2.5'),
  summaryCard: cn('gap-2.5 px-[18px] py-4 max-[480px]:px-3.5 max-[480px]:py-3.5'),
  summaryLabel: cn('text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase'),
  summaryValue: cn(
    'font-display text-[34px] leading-none font-semibold text-foreground lining-nums tabular-nums',
  ),
  summaryTotal: cn('font-sans text-[14px] font-normal text-muted-foreground'),
  summaryHint: cn('text-[12.5px] text-muted-foreground'),
  meter: cn(
    'gap-0 [&_[data-slot=progress-indicator]]:bg-success-solid [&_[data-slot=progress-track]]:h-1.5',
  ),
  // Búsqueda y filtros
  toolbar: cn('flex flex-col gap-3 md:flex-row md:items-center md:justify-between'),
  search: cn('h-11 md:max-w-[380px]'),
  // Lista
  listCard: cn('gap-0 py-0'),
  list: cn('flex flex-col'),
  row: cn(
    'flex flex-col gap-3 border-b border-muted px-[18px] py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:gap-4',
  ),
  rowEntered: cn('bg-success-bg/45'),
  rowMain: cn('min-w-0 flex-1'),
  rowName: cn('text-[15px] leading-snug font-semibold break-words text-foreground'),
  // Quien no puede ingresar (no confirmó, canceló) se atenúa
  rowNameOff: cn('font-medium text-muted-foreground'),
  rowMeta: cn(
    'mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted-foreground tabular-nums',
  ),
  rowTable: cn('font-semibold text-foreground'),
  rowActions: cn('flex shrink-0 flex-wrap items-center gap-2 sm:justify-end'),
  rowHint: cn('text-[13px] text-muted-foreground sm:max-w-[250px] sm:text-right'),
  checkInButton: cn('h-11 max-sm:w-full'),
  // Pases extra de quien ya ingresó: − 1 de 2 +
  stepper: cn('flex items-center gap-1'),
  stepperValue: cn('min-w-[104px] text-center text-[13px] text-muted-foreground tabular-nums'),
  stepperStrong: cn('font-semibold text-foreground'),
  undoButton: cn('text-muted-foreground'),
  more: cn('flex justify-center border-t px-[18px] py-3'),
  skeletonRow: cn('h-[58px] rounded-lg'),
  skeletonList: cn('flex flex-col gap-2 p-[18px]'),
  // Diálogo de ingreso con acompañantes
  dialogBody: cn('flex flex-col items-center gap-4 py-1'),
  dialogQuestion: cn('text-center text-[14px] font-medium text-foreground'),
  counter: cn('flex items-center gap-5'),
  counterButton: cn('size-12 rounded-full [&_svg:not([class*=size-])]:size-5'),
  counterValue: cn(
    'min-w-[64px] text-center font-display text-[52px] leading-none font-semibold text-foreground lining-nums tabular-nums',
  ),
  counterQuick: cn('flex flex-wrap justify-center gap-2'),
  dialogSummary: cn('text-center text-[13px] text-muted-foreground'),
  srOnly: cn('sr-only'),
} as const
