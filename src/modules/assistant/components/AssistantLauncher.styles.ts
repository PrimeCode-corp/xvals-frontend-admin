import { cn } from '@/shared/utils/cn'

export const assistantLauncherStyles = {
  root: cn('fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 md:right-6 md:bottom-6'),
  button: cn(
    'size-14 rounded-full bg-ciruela text-marfil shadow-[0_10px_24px_-8px_rgb(74_29_63/0.7)] hover:bg-vino [&_svg]:size-6',
  ),
} as const
