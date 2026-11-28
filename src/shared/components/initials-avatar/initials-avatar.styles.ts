import { cn } from '@/shared/utils/cn'

export const initialsAvatarStyles = {
  base: cn(
    'grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-semibold tracking-[0.02em] select-none',
  ),
  lg: cn('size-11 text-[15px]'),
  /** Tonos de marca: ciruela, rosa vals, oro champán, salvia, azul pizarra, lavanda. */
  tones: [
    cn('bg-[#f6eef3] text-[#4a1d3f]'),
    cn('bg-[#fbeff0] text-[#9c4a5a]'),
    cn('bg-[#f8f0e2] text-[#8a6326]'),
    cn('bg-[#eef3ef] text-[#3d6650]'),
    cn('bg-[#eef1f6] text-[#465a7a]'),
    cn('bg-[#f3edf6] text-[#6b4a7c]'),
  ],
} as const
