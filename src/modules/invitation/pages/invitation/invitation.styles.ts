import { cn } from '@/shared/utils/cn'

// Página pública sin layout: fondo, ancho y padding van aquí.
export const invitationStyles = {
  page: cn(
    'flex min-h-svh justify-center bg-marfil bg-[radial-gradient(90%_50%_at_50%_0%,rgb(232_180_184/0.35)_0%,transparent_70%)] px-4 pt-7 pb-10 text-center text-base',
  ),
  container: cn('flex w-full max-w-[560px] flex-col gap-4.5'),
  // Portada
  hero: cn(
    'relative aspect-[4/3] overflow-hidden rounded-3xl bg-ciruela shadow-[0_18px_40px_-18px_rgb(43_15_36/0.45)]',
  ),
  heroImage: cn('size-full object-cover'),
  heroOverlay: cn(
    'absolute inset-0 flex flex-col items-center justify-end gap-0.5 bg-linear-to-b from-vino/0 from-35% to-vino/90 px-5 pt-6 pb-6.5',
  ),
  heroTag: cn('text-xs font-medium tracking-[0.3em] text-oro-claro uppercase'),
  heroTitle: cn(
    'font-display text-[clamp(2.1rem,8vw,3rem)] leading-tight font-semibold text-marfil italic',
  ),
  // Tarjeta
  card: cn(
    'rounded-3xl border bg-card px-4.5 pt-6.5 pb-5.5 shadow-[0_10px_30px_-18px_rgb(43_15_36/0.35)] sm:px-6.5 sm:pt-7.5',
  ),
  welcome: cn('mb-5.5 flex flex-col items-center gap-2.5'),
  badge: cn(
    'inline-flex items-center gap-3 text-[11px] font-medium tracking-[0.26em] text-ciruela uppercase before:h-px before:w-9 before:bg-oro after:h-px after:w-9 after:bg-oro',
  ),
  greeting: cn('font-display text-[2rem] leading-tight font-semibold text-ciruela italic'),
  invitationText: cn('max-w-[40ch] font-display text-xl leading-snug text-muted-foreground'),
  // Datos del evento
  infoGrid: cn('mb-4.5 grid grid-cols-1 gap-2.5 text-left min-[380px]:grid-cols-2'),
  infoItem: cn('flex min-w-0 items-center gap-2.5 rounded-2xl border bg-[#fdfaf6] p-3'),
  infoIcon: cn(
    'grid size-9 shrink-0 place-items-center rounded-full bg-warning-bg text-oro [&_svg]:size-4.5',
  ),
  infoText: cn('flex min-w-0 flex-col'),
  infoLabel: cn('text-[10.5px] font-medium tracking-[0.14em] text-muted-foreground uppercase'),
  infoValue: cn('text-[0.95rem] font-medium wrap-anywhere text-vino first-letter:uppercase'),
  mapRow: cn('mb-5.5 flex justify-center'),
  // Botones píldora
  pillOutline: cn('h-[46px] border-[1.5px] px-6 text-[0.95rem]'),
  // Confirmación
  section: cn('border-t pt-5.5'),
  sectionTitle: cn('mb-1 font-display text-[1.75rem] font-semibold text-ciruela'),
  sectionDesc: cn('mb-4.5 text-[0.92rem] text-muted-foreground'),
  feedback: cn('mb-4 rounded-2xl border px-3.5 py-3 text-[0.92rem] font-medium'),
  feedbackSuccess: cn('border-success-border bg-success-bg text-success'),
  feedbackInfo: cn('border-[#ecd9b5] bg-warning-bg text-ciruela'),
  passesGroup: cn('mb-5'),
  passesLabel: cn('mb-2.5 block text-[0.9rem] font-medium text-vino'),
  passesRow: cn('flex flex-wrap justify-center gap-2'),
  passButton: cn(
    'h-[38px] px-4 text-[0.88rem] aria-[pressed=false]:border-input aria-[pressed=false]:bg-card aria-[pressed=false]:text-body aria-[pressed=false]:hover:border-ciruela aria-[pressed=false]:hover:bg-card',
  ),
  // Formulario
  fieldset: cn('mb-4.5 rounded-2xl border bg-[#fdfaf6] px-4 pt-4 pb-2 text-left'),
  legend: cn('px-2 font-display text-xl font-semibold text-ciruela italic'),
  formHint: cn('mb-3 text-[0.8rem] text-muted-foreground'),
  formGrid: cn('mb-2 grid grid-cols-1 gap-3 sm:grid-cols-2'),
  wide: cn('sm:col-span-2'),
  label: cn('text-[0.82rem] font-medium text-vino'),
  input: cn('h-10 rounded-xl bg-card'),
  readonly: cn('h-10 rounded-xl bg-secondary text-muted-foreground'),
  companion: cn('border-t border-dashed pt-3 first-of-type:border-t-0 first-of-type:pt-0'),
  companionTitle: cn('mb-2 block text-xs font-semibold tracking-wide text-oro uppercase'),
  messageField: cn('mb-4 text-left'),
  textarea: cn('rounded-xl bg-card'),
  consent: cn('mb-1 items-start text-left'),
  consentText: cn('text-[0.8rem] leading-relaxed font-normal text-muted-foreground'),
  consentError: cn('mb-3 text-left'),
  buttons: cn('mt-5 flex flex-col gap-2.5'),
  confirmButton: cn(
    'h-[52px] w-full px-6 text-[1.02rem] shadow-[0_8px_18px_-8px_rgb(74_29_63/0.6)] hover:-translate-y-px hover:bg-vino',
  ),
  declineButton: cn(
    'h-[46px] w-full border-[1.5px] border-input text-[0.95rem] text-muted-foreground hover:border-ciruela hover:bg-accent hover:text-ciruela',
  ),
  footerNote: cn('mt-5.5 border-t pt-4.5 font-display text-lg text-muted-foreground italic'),
  brand: cn('flex flex-col items-center gap-1.5 text-xs tracking-wide text-muted-foreground'),
  brandLogo: cn('h-6 w-auto'),
  // Estados de carga y error
  stateCard: cn('flex flex-col items-center gap-3 py-10'),
  stateIcon: cn(
    'grid size-16 place-items-center rounded-full bg-accent text-ciruela [&_svg]:size-7.5',
  ),
  stateIconError: cn('bg-danger-bg text-destructive'),
  spinning: cn('animate-pulse'),
  stateTitle: cn('font-display text-2xl font-semibold text-ciruela'),
  stateText: cn('text-sm text-muted-foreground'),
} as const
