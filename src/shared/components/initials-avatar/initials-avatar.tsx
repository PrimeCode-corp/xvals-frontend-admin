import { cn } from '@/shared/utils/cn'

import { getInitials } from './initials'
import { initialsAvatarStyles as styles } from './initials-avatar.styles'

function toneIndex(name: string): number {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return hash % styles.tones.length
}

interface IInitialsAvatarProps {
  name?: string
  size?: 'default' | 'lg'
}

/** Avatar con iniciales y un color estable por nombre. */
export function InitialsAvatar({ name = '', size = 'default' }: IInitialsAvatarProps) {
  return (
    <span
      className={cn(styles.base, styles.tones[toneIndex(name)], size === 'lg' && styles.lg)}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  )
}
