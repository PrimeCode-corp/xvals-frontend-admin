import { cn } from '@/shared/utils/cn'

export const unlinkRequestStyles = {
  noticeAction: cn('mt-2.5'),
  form: cn('grid gap-5'),
  entries: cn('flex flex-col gap-4'),
  entryHead: cn('flex flex-wrap items-baseline justify-between gap-x-3'),
  entryLabel: cn('text-[13px] font-semibold text-foreground'),
  entryDate: cn('text-xs text-muted-foreground'),
  entryText: cn('mt-1 text-sm wrap-anywhere whitespace-pre-line text-body'),
  entryEmpty: cn('mt-1 text-sm text-muted-foreground'),
  textHelp: cn('flex justify-between gap-3'),
} as const
