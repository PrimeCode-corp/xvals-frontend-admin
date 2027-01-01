import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/), con las medidas del panel original.
export const chatStyles = {
  page: cn('flex flex-col gap-5'),
  layout: cn(
    'grid h-[calc(100svh-212px)] min-h-[520px] grid-cols-1 gap-0 overflow-hidden py-0 min-[900px]:grid-cols-[320px_minmax(0,1fr)]',
  ),
  // Lista de conversaciones
  listPane: cn(
    'flex max-h-80 min-h-0 flex-col border-b min-[900px]:max-h-none min-[900px]:border-r min-[900px]:border-b-0',
  ),
  listHead: cn('flex flex-col gap-2.5 border-b p-3.5'),
  listHeadRow: cn('flex items-center justify-between'),
  listTitle: cn('font-display text-xl leading-tight font-semibold text-foreground'),
  count: cn(
    'grid h-5 min-w-[22px] place-items-center rounded-full bg-muted px-[7px] text-[11px] font-semibold text-body tabular-nums',
  ),
  list: cn('flex min-h-0 flex-1 flex-col overflow-y-auto p-1.5'),
  listMessage: cn('flex items-center gap-2 p-3 text-muted-foreground'),
  contact: cn(
    'flex w-full items-center gap-2.5 rounded-[10px] p-2.5 text-left transition-colors hover:bg-surface-2 aria-current:bg-accent',
  ),
  contactMain: cn('flex min-w-0 flex-1 flex-col'),
  contactName: cn('truncate text-[13.5px] font-semibold text-foreground'),
  contactSub: cn('text-xs text-muted-foreground'),
  // Conversación
  mainPane: cn('flex min-h-0 min-w-0 flex-col max-[899px]:min-h-[520px]'),
  mainHead: cn('flex flex-wrap items-center gap-3 border-b px-4 py-3'),
  mainHeadInfo: cn('min-w-[180px] flex-1'),
  mainHeadName: cn('truncate font-display text-[22px] leading-tight font-semibold text-foreground'),
  metaRow: cn(
    'mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground [&_svg]:size-[13px]',
  ),
  metaItem: cn('inline-flex items-center gap-1'),
  headActions: cn('flex flex-wrap items-center gap-2'),
  stream: cn(
    'flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-surface-2 bg-[radial-gradient(circle_at_1px_1px,rgb(15_23_42/0.05)_1px,transparent_0)] bg-size-[18px_18px] p-5',
  ),
  loading: cn('flex items-center gap-2 text-muted-foreground'),
  emptyActions: cn('flex flex-wrap justify-center gap-2'),
  msgRow: cn('flex'),
  msgRowOut: cn('justify-end'),
  msg: cn(
    'max-w-[min(520px,80%)] rounded-xl px-3 pt-2 pb-1.5 text-[13.5px] leading-normal break-words whitespace-pre-wrap shadow-xs',
  ),
  msgIn: cn('rounded-tl-[4px] border bg-card text-foreground'),
  msgOut: cn('rounded-tr-[4px] bg-primary text-white'),
  msgFailed: cn('border border-danger-border bg-danger-bg text-destructive'),
  msgMeta: cn('mt-0.5 flex items-center justify-end gap-1 text-[11px] opacity-75 [&_svg]:size-3'),
  readIcon: cn('text-[#a5f3fc]'),
  composer: cn('flex flex-wrap items-start gap-2 border-t bg-card px-4 py-3'),
  composerClosed: cn('border-t bg-card px-4 py-3 text-[13px] text-muted-foreground'),
  composerField: cn('min-w-[200px] flex-1'),
} as const
