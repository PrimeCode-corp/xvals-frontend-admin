import { cn } from '@/shared/utils/cn'

/**
 * Tonos del logotipo según el fondo:
 * ciruela (fondo claro), marfil (fondo ciruela/oscuro), rosa (fondo rosa), tinta (una tinta, `currentColor`).
 */
export const wordmarkTones = {
  ciruela: { text: cn('fill-ciruela'), crown: cn('fill-oro') },
  marfil: { text: cn('fill-marfil'), crown: cn('fill-oro-claro') },
  rosa: { text: cn('fill-ciruela'), crown: cn('fill-ciruela') },
  tinta: { text: cn('fill-current'), crown: cn('fill-current') },
} as const

export const appIconStyles = {
  background: cn('fill-ciruela'),
  letters: cn('fill-marfil'),
  crown: cn('fill-oro-claro'),
} as const
