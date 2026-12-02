import { cn } from '@/shared/utils/cn'

export const settingsStyles = {
  page: cn('flex flex-col gap-5'),
  card: cn('max-w-[760px]'),
  cardHeader: cn('border-b pb-4'),
  row: cn('flex items-start justify-between gap-6'),
  rowText: cn('flex min-w-0 flex-col gap-1'),
  rowTitle: cn('font-semibold text-foreground'),
  rowDescription: cn('text-[13px] text-muted-foreground'),
  note: cn('mt-4'),
  loading: cn('flex items-center gap-2 text-muted-foreground'),
} as const
