import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/), con las medidas del panel original.
export const deliveriesStyles = {
  page: cn('flex flex-col gap-5'),
  cardHeader: cn(''),
  cardTitle: cn(''),
  stack: cn('flex flex-col gap-4'),
  // Selector de canal
  channelGroup: cn('grid grid-cols-1 gap-3 sm:grid-cols-2'),
  channelOption: cn(
    'flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] bg-card p-3.5 text-left transition-colors hover:border-input has-data-checked:border-primary has-data-checked:bg-accent has-data-checked:ring-3 has-data-checked:ring-primary/16',
  ),
  channelRadio: cn('sr-only'),
  optionText: cn('flex flex-col'),
  optionTitle: cn('block text-sm font-semibold text-foreground'),
  optionHint: cn('mt-0.5 block text-xs text-muted-foreground'),
  fallback: cn(
    'flex cursor-pointer items-start gap-3 rounded-xl border bg-surface-2 px-3.5 py-3 [&_[data-slot=checkbox]]:mt-0.5',
  ),
  submitRow: cn('flex'),
  // Resultado
  result: cn('mt-5 flex flex-col gap-2.5'),
  confirmWarning: cn('mt-2 block font-medium text-warning'),
  resultSummary: cn('grid grid-cols-3 gap-2.5'),
  resultStat: cn('rounded-lg border bg-surface-2 px-3 py-2.5'),
  resultLabel: cn('block text-xs text-muted-foreground'),
  resultValue: cn(
    'font-display text-[26px] leading-tight font-semibold text-foreground lining-nums tabular-nums',
  ),
  success: cn('text-success'),
  danger: cn('text-destructive'),
  failureList: cn('mt-2.5 flex max-h-[220px] flex-col gap-1.5 overflow-y-auto'),
  failureItem: cn(
    'rounded-lg bg-danger-bg px-2.5 py-2 text-[12.5px] text-destructive [&_strong]:text-foreground',
  ),
  // Envíos sin terminar
  batchList: cn('flex flex-col gap-3'),
  batchItem: cn('flex flex-col gap-3 rounded-xl border bg-surface-2 px-3.5 py-3'),
  batchHead: cn('flex flex-wrap items-center justify-between gap-3'),
  retryRow: cn('mt-2.5'),
  // Historial
  historyCard: cn('gap-0 pb-0'),
  historyHeader: cn('border-b pb-4'),
  toolbar: cn('flex flex-wrap items-center gap-3 border-b px-5 py-3.5'),
  search: cn('w-[300px] max-w-full'),
  toolbarEnd: cn('flex items-center gap-2'),
  spin: cn('animate-spin'),
  person: cn('flex min-w-[180px] items-center gap-3'),
  personText: cn('min-w-0'),
  recipient: cn('flex items-baseline gap-2'),
  title: cn('font-semibold text-foreground'),
  sub: cn('mt-px max-w-[220px] truncate font-mono text-xs text-muted-foreground'),
  channelLine: cn('inline-flex items-center gap-1.5 [&_svg]:size-[15px]'),
  whatsappIcon: cn('text-whatsapp'),
  emailIcon: cn('text-primary'),
  providerId: cn('flex items-center gap-1'),
  providerCode: cn('max-w-[120px] truncate font-mono text-[12.5px] text-foreground'),
  copyButton: cn('size-[26px] text-muted-foreground'),
  muted: cn('text-muted-foreground'),
  errorText: cn('block max-w-[200px] truncate text-destructive data-[tone=warning]:text-warning'),
  emptyCell: cn('p-0'),
} as const
