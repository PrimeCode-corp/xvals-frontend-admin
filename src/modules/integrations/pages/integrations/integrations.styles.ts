import { cn } from '@/shared/utils/cn'

// Estilos de la página y de sus componentes (components/), con las medidas del panel original.
export const integrationsStyles = {
  page: cn('flex flex-col gap-5'),
  /** Formulario a la izquierda, ayuda a la derecha (apilados en pantallas angostas). */
  row: cn('grid items-start gap-5 min-[1100px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]'),
  cardHeader: cn('border-b pb-4'),
  cardTitle: cn(''),
  formGrid: cn('grid grid-cols-1 gap-x-[18px] gap-y-4 sm:grid-cols-2'),
  span2: cn('sm:col-span-2'),
  mono: cn('font-mono text-[13px]'),
  loading: cn('flex items-center gap-2 text-muted-foreground'),
  actions: cn('mt-4 flex flex-wrap items-center justify-end gap-2.5'),
  actionsStart: cn('mr-auto'),
  result: cn('mt-4'),
  kvList: cn(
    'mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13px] [&_dd]:font-medium [&_dd]:text-foreground',
  ),
  kvTerm: cn('text-muted-foreground'),
  // Modo de envío (Sandbox / Producción)
  modeGroup: cn('grid grid-cols-1 gap-3 sm:grid-cols-2'),
  modeOption: cn(
    'flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] bg-card p-3.5 text-left transition-colors hover:border-input has-data-checked:border-primary has-data-checked:bg-accent has-data-checked:ring-3 has-data-checked:ring-primary/16',
  ),
  modeRadio: cn('sr-only'),
  modeText: cn('flex flex-col'),
  modeTitle: cn('block text-sm font-semibold text-foreground'),
  modeHint: cn('mt-0.5 block text-xs text-muted-foreground'),
  // Correo de prueba
  testBox: cn('-mb-[18px] rounded-b-[18px] border-t bg-surface-2 pt-[18px] pb-5'),
  testTitle: cn(
    'flex items-center gap-2 font-display text-xl leading-tight font-semibold text-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground',
  ),
  testRow: cn('mt-3 flex items-start gap-2'),
  testInput: cn('min-w-0 flex-1'),
  lastTest: cn(
    'mt-3 flex items-center gap-1.5 text-xs text-muted-foreground [&_svg]:size-3 [&_svg]:-translate-y-px',
  ),
  // Ayuda
  helpBody: cn('flex flex-col gap-4'),
  helpLabel: cn('mb-1.5 block text-[11.5px] font-semibold tracking-[0.05em] text-faint uppercase'),
  /** Pasos numerados con círculos, como el original. */
  steps: cn(
    'flex flex-col gap-3 [counter-reset:step] [&>li]:relative [&>li]:pl-9 [&>li]:text-[13px] [&>li]:leading-[1.55] [&>li]:text-body [&>li]:[counter-increment:step] [&>li]:before:absolute [&>li]:before:-top-px [&>li]:before:left-0 [&>li]:before:grid [&>li]:before:size-6 [&>li]:before:place-items-center [&>li]:before:rounded-full [&>li]:before:bg-accent [&>li]:before:text-xs [&>li]:before:font-semibold [&>li]:before:text-primary [&>li]:before:content-[counter(step)]',
  ),
  strong: cn('font-semibold text-foreground'),
  link: cn('inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline'),
  linkIcon: cn('size-[11px]'),
  avatarRow: cn('flex items-center gap-3'),
  avatar: cn(
    'grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted text-muted-foreground [&_svg]:size-5',
  ),
  avatarImg: cn('size-full object-cover'),
  dnsRecord: cn('mt-2 rounded-lg border bg-card p-3'),
  dnsTitle: cn('text-[12.5px] font-semibold text-foreground'),
  dnsValue: cn('flex min-w-0 items-center gap-1 [&_code]:break-all'),
  dnsNote: cn('mt-2 text-xs text-muted-foreground'),
  dnsWarning: cn(
    'mt-2 flex items-center gap-1.5 text-xs font-medium text-warning [&_svg]:size-3.5',
  ),
  code: cn('rounded-[4px] bg-muted px-[5px] py-px font-mono text-[11.5px] text-foreground'),
} as const
