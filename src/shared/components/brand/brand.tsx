import { appIconStyles, wordmarkTones } from './brand.styles'
import { APP_ICON, WORDMARK } from './logo-data'

export type WordmarkTone = keyof typeof wordmarkTones

interface IWordmarkProps {
  tone?: WordmarkTone
  className?: string
  title?: string
}

/** Logotipo XVals (X + V-corona + als). */
export function Wordmark({ tone = 'ciruela', className, title = 'XVals' }: IWordmarkProps) {
  const styles = wordmarkTones[tone]
  return (
    <svg className={className} viewBox={WORDMARK.viewBox} role="img" aria-label={title}>
      <path d={WORDMARK.letters} className={styles.text} />
      <path d={WORDMARK.crown} className={styles.crown} />
      {WORDMARK.dots.map((d) => (
        <circle key={d.cx} cx={d.cx} cy={d.cy} r={d.r} className={styles.crown} />
      ))}
    </svg>
  )
}

interface IAppIconProps {
  className?: string
  title?: string
}

/** Ícono de app: cuadrado ciruela con X marfil y V-corona dorada. */
export function AppIcon({ className, title = 'XVals' }: IAppIconProps) {
  return (
    <svg className={className} viewBox="0 0 512 512" role="img" aria-label={title}>
      <rect width="512" height="512" rx="112" className={appIconStyles.background} />
      <path d={APP_ICON.letters} className={appIconStyles.letters} />
      <path d={APP_ICON.crown} className={appIconStyles.crown} />
      {APP_ICON.dots.map((d) => (
        <circle key={d.cx} cx={d.cx} cy={d.cy} r={d.r} className={appIconStyles.crown} />
      ))}
    </svg>
  )
}
