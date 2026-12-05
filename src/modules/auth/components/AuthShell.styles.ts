import { cn } from '@/shared/utils/cn'

/**
 * Páginas de acceso en dos mitades: a la izquierda la foto del salón con un velo ciruela, la marca y
 * un lema; a la derecha el formulario sobre marfil. En móvil la foto queda de fondo, bajo el velo, y el
 * formulario va en una tarjeta marfil con filete dorado interior, como una invitación impresa.
 */
export const authShellStyles = {
  page: cn(
    'relative grid min-h-svh bg-vino lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:bg-marfil xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]',
  ),

  // Foto: fondo a pantalla completa en móvil, panel izquierdo en escritorio
  visual: cn('absolute inset-0 overflow-hidden lg:relative lg:inset-auto'),
  image: cn(
    'size-full object-cover object-[50%_40%] motion-safe:animate-in motion-safe:duration-1000 motion-safe:fade-in',
  ),
  veil: cn(
    'absolute inset-0 bg-[linear-gradient(165deg,rgb(74_29_63/0.88)_0%,rgb(43_15_36/0.94)_100%)] lg:bg-[linear-gradient(180deg,rgb(43_15_36/0.55)_0%,rgb(43_15_36/0.05)_35%,rgb(43_15_36/0.15)_60%,rgb(43_15_36/0.85)_100%)]',
  ),
  visualContent: cn('absolute inset-0 hidden flex-col justify-between p-12 lg:flex xl:p-14'),
  visualWordmark: cn('h-10 w-auto self-start drop-shadow-[0_2px_10px_rgb(43_15_36/0.45)]'),
  visualCopy: cn('flex max-w-[30ch] flex-col gap-3'),
  visualKicker: cn('text-[12px] font-semibold tracking-[0.32em] text-oro-claro uppercase'),
  visualQuote: cn(
    'font-display text-[40px] leading-[1.08] font-medium text-marfil drop-shadow-[0_2px_14px_rgb(43_15_36/0.5)] xl:text-[46px]',
  ),

  // Formulario
  main: cn('relative flex items-center justify-center px-4 py-10 lg:px-12 lg:py-14'),
  column: cn('flex w-full max-w-[420px] flex-col items-center gap-7'),
  card: cn(
    "relative w-full rounded-[22px] bg-marfil px-6 pt-9 pb-8 text-body shadow-lg before:pointer-events-none before:absolute before:inset-2 before:rounded-[16px] before:border before:border-oro/35 before:content-[''] motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:zoom-in-[0.97] sm:px-9 lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0 lg:pb-0 lg:shadow-none lg:before:hidden",
  ),
  header: cn(
    'mb-7 flex flex-col items-center gap-2 text-center lg:mb-8 lg:items-start lg:text-left',
  ),
  /** Logo y título en una fila, centrados entre sí. En pantallas chicas ambos se achican para no apilarse. */
  headingRow: cn('mb-1 flex items-center justify-center gap-3 sm:gap-4 lg:justify-start'),
  icon: cn('size-11 shrink-0 drop-shadow-[0_6px_14px_rgb(43_15_36/0.25)] sm:size-14'),
  title: cn(
    'min-w-0 text-left font-display text-[26px] leading-[1.05] font-semibold text-balance text-ciruela sm:text-[34px] lg:text-[40px]',
  ),
  description: cn('max-w-[32ch] text-[14px] leading-relaxed text-muted-foreground'),
  // La marca ya va sobre la foto en escritorio
  footer: cn('flex flex-col items-center gap-1 text-center lg:hidden'),
  wordmark: cn('h-9 w-auto opacity-90'),
  tagline: cn('font-display text-[17px] text-rosa/85 italic'),
} as const

export const authFormStyles = {
  /** Fila entre la etiqueta y su enlace (p. ej. "¿Olvidaste tu contraseña?"). */
  labelRow: cn('flex items-baseline justify-between gap-3'),
  link: cn(
    'rounded-sm text-[13px] font-medium text-ciruela underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-primary/16 focus-visible:outline-none',
  ),
  submit: cn('h-11 w-full text-[15px]'),
  secondaryActions: cn('flex flex-wrap items-center justify-between gap-2'),
  centeredLink: cn('mx-auto'),
  hint: cn('text-[13px] text-muted-foreground'),
} as const
