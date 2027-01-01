import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/)
export const deletedParticipantsStyles = {
  page: cn('flex flex-col gap-5'),
  loading: cn('flex items-center gap-2 text-sm text-muted-foreground'),
  calloutAction: cn('mt-2.5'),
  card: cn('gap-0 py-0'),
  toolbar: cn('flex flex-wrap items-center gap-3 border-b px-5 py-3.5'),
  search: cn('w-[300px] max-w-full'),
  toolbarEnd: cn('ml-auto flex flex-wrap items-center gap-2'),
  selectAll: cn('flex cursor-pointer items-center gap-2.5 text-[13px] font-medium text-body'),
  // Filas: en un teléfono, el botón baja y nada queda fuera de la pantalla
  row: cn('flex items-start gap-3 border-b px-5 py-3.5 last:border-b-0'),
  rowCheckbox: cn('mt-1'),
  rowBody: cn(
    'flex min-w-0 flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between',
  ),
  rowText: cn('max-w-full min-w-0'),
  name: cn('font-semibold wrap-anywhere text-foreground'),
  sub: cn('mt-px text-xs wrap-anywhere text-muted-foreground'),
  badges: cn('mt-1.5 flex flex-wrap items-center gap-1.5'),
  reference: cn('inline-flex items-center gap-0.5'),
  // Diálogo
  dialogBody: cn('flex flex-col gap-4 text-sm text-body'),
  points: cn('flex list-disc flex-col gap-1.5 pl-5'),
  names: cn('mt-1.5 flex max-h-44 list-disc flex-col gap-0.5 overflow-y-auto pl-4'),
  section: cn('flex flex-col gap-2'),
  sectionTitle: cn('font-semibold text-foreground'),
  duplicate: cn('flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5'),
  match: cn('mt-px block text-xs text-muted-foreground'),
  duplicateText: cn('min-w-0 wrap-anywhere'),
} as const
