import { cn } from '@/shared/utils/cn'

export const unlinkPeopleDialogStyles = {
  dialog: cn('max-h-[90vh] overflow-y-auto sm:max-w-[600px]'),
  dialogForm: cn('flex flex-col gap-4'),
  // Elegir quién conserva el quinceaños
  option: cn(
    'flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] bg-card p-3.5 text-left transition-colors hover:border-input has-data-checked:border-primary has-data-checked:bg-accent',
  ),
  optionRadio: cn('mt-0.5'),
  optionText: cn('flex min-w-0 flex-col'),
  optionTitle: cn('text-sm font-semibold text-foreground'),
  optionHint: cn('mt-0.5 text-[13px] text-muted-foreground'),
} as const
