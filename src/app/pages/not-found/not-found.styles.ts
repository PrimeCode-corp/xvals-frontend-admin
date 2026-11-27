import { cn } from '@/shared/utils/cn'

// Sin layout: el padding y el ancho van aquí.
export const notFoundStyles = {
  page: cn('mx-auto max-w-md px-4 py-16 text-center'),
  title: cn('text-3xl font-bold'),
  message: cn('mt-2 text-muted-foreground'),
  link: cn('mt-4 inline-block text-primary hover:underline'),
} as const
