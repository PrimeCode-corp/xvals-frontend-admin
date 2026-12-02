import { cn } from '@/shared/utils/cn'

export const resetPasswordStyles = {
  body: cn('flex flex-col gap-5'),
  back: cn('self-center'),
  loading: cn('flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground'),
  username: cn('text-sm text-muted-foreground'),
  usernameValue: cn('font-semibold text-foreground'),
} as const
