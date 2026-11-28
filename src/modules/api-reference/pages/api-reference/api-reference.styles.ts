import { cn } from '@/shared/utils/cn'

export const apiReferenceStyles = {
  page: cn('flex flex-col gap-5'),
  grid: cn('grid items-start gap-5 min-[1100px]:grid-cols-2'),
  card: cn(''),
  body: cn('flex flex-col gap-3.5'),
  label: cn(
    'mb-1.5 flex items-center gap-1 text-[11.5px] font-semibold tracking-[0.05em] text-faint uppercase [&_svg]:size-[11px]',
  ),
  method: cn(
    'inline-flex h-[22px] items-center rounded-md border border-info-border bg-info-bg px-2 font-mono text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap text-info',
  ),
  methodPost: cn('border-success-border bg-success-bg text-success'),
  url: cn(
    'block overflow-x-auto rounded-lg border bg-surface-2 px-3 py-2.5 font-mono text-[12.5px] whitespace-nowrap text-foreground',
  ),
  headers: cn('flex flex-col gap-1'),
  header: cn('font-mono text-xs text-foreground'),
  usage: cn('text-body'),
  code: cn(
    'max-h-80 overflow-x-auto rounded-[10px] bg-vino px-4 py-3.5 font-mono text-xs leading-relaxed text-[#f3e7ee]',
  ),
} as const
