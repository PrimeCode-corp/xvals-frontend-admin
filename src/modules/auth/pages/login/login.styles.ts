import { cn } from '@/shared/utils/cn'

export const loginStyles = {
  notices: cn('mb-5 flex flex-col gap-3'),
  form: cn('flex flex-col gap-5'),
  destination: cn('font-medium break-all text-foreground'),
  backButton: cn('-ml-2'),
} as const
