import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/).
export const webInvitationStyles = {
  page: cn('flex flex-col gap-5'),
  body: cn('flex flex-col gap-4'),
  loading: cn('flex items-center gap-2 text-sm text-muted-foreground'),
  status: cn('flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13.5px] text-body'),
  actions: cn('flex flex-wrap gap-2'),
  retry: cn('mt-2.5'),
  facts: cn('grid gap-x-6 gap-y-3 sm:grid-cols-2'),
  factLabel: cn('text-xs text-muted-foreground'),
  factValue: cn('mt-0.5 text-[13.5px] text-foreground'),
  // Token con su botón de copiar
  tokenRow: cn('mt-1 flex items-start gap-2'),
  token: cn(
    'min-w-0 flex-1 rounded-lg border bg-surface-2 px-2.5 py-1.5 font-mono text-[12.5px] break-all text-foreground select-all',
  ),
  dialog: cn('max-h-[90vh] overflow-y-auto sm:max-w-[560px]'),
} as const
