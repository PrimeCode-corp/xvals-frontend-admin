import { cn } from '@/shared/utils/cn'

export const assistantLauncherStyles = {
  // Pestaña que cuelga del borde superior del header, centrada; el chat se abre debajo.
  root: cn('absolute top-0 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-2'),
  button: cn(
    'h-10 w-24 rounded-t-none rounded-b-full bg-ciruela pb-1 text-marfil shadow-[0_8px_18px_-8px_rgb(74_29_63/0.7)] hover:bg-vino [&_svg]:size-5',
  ),
} as const
