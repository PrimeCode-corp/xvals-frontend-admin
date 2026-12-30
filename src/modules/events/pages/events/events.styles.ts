import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/).
export const eventsStyles = {
  page: cn('flex flex-col gap-5'),
  loading: cn('flex items-center gap-2 text-sm text-muted-foreground'),
  calloutAction: cn('mt-2.5'),
  grid: cn('grid items-start gap-4 min-[1300px]:grid-cols-3 sm:grid-cols-2'),
  // Tarjeta de un evento
  card: cn('gap-0 py-0'),
  head: cn('flex items-start gap-3 px-[18px] pt-4'),
  headText: cn('min-w-0 flex-1'),
  title: cn('truncate font-display text-[24px] leading-tight font-semibold text-foreground'),
  name: cn('mt-0.5 truncate text-[13px] text-muted-foreground'),
  headEnd: cn('flex shrink-0 flex-wrap items-center justify-end gap-1'),
  facts: cn('flex flex-col gap-2 px-[18px] py-4 text-[13.5px] text-body'),
  fact: cn('flex items-center gap-2.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-faint'),
  factText: cn('min-w-0 truncate'),
  footer: cn('flex border-t px-[18px] py-3'),
  footerButton: cn('w-full'),
  // Formulario
  dialog: cn('max-h-[90vh] overflow-y-auto sm:max-w-[600px]'),
  dialogForm: cn('flex flex-col gap-4'),
  publicId: cn('text-xs break-all text-muted-foreground'),
  // Elegir quién conserva el quinceaños
  option: cn(
    'flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] bg-card p-3.5 text-left transition-colors hover:border-input has-data-checked:border-primary has-data-checked:bg-accent',
  ),
  optionRadio: cn('mt-0.5'),
  optionText: cn('flex min-w-0 flex-col'),
  optionTitle: cn('text-sm font-semibold text-foreground'),
  optionHint: cn('mt-0.5 text-[13px] text-muted-foreground'),
  formRow: cn('grid gap-4 sm:grid-cols-2'),
} as const
