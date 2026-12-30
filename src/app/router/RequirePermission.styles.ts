import { cn } from '@/shared/utils/cn'

export const requirePermissionStyles = {
  pending: cn('flex items-center gap-2 py-16 text-sm text-muted-foreground'),
  notice: cn('mb-5'),
} as const
