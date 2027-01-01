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
  request: cn('px-[18px] pb-4'),
  footer: cn('flex border-t px-[18px] py-3'),
  footerButton: cn('w-full'),
  // Formulario
  // El margen de scroll evita que un campo enfocado, o su error, quede bajo el encabezado o los botones, que son fijos
  dialog: cn(
    '*:data-[slot=dialog-body]:scroll-pt-36 *:data-[slot=dialog-body]:scroll-pb-44 sm:max-w-[600px]',
  ),
  dialogForm: cn('flex min-w-0 flex-col gap-4'),
  // Deja sitio al error del último campo, que aparece cuando el scroll ya se detuvo
  formFields: cn('pb-8'),
  formSection: cn('min-w-0'),
  formLegend: cn('font-display text-[20px]! leading-tight font-semibold'),
  reference: cn('flex items-center gap-1 text-xs text-muted-foreground'),
  publicId: cn('text-xs break-all text-muted-foreground'),
  formRow: cn('grid gap-4 sm:grid-cols-2'),
} as const
