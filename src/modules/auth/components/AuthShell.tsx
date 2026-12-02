import type { ReactNode } from 'react'

import salon900 from '@/assets/auth/salon-900.webp'
import salon1600 from '@/assets/auth/salon-1600.webp'
import { AppIcon, Wordmark } from '@/shared/components/brand'

import { authShellStyles as styles } from './AuthShell.styles'

interface IAuthShellProps {
  title: string
  description?: ReactNode
  children: ReactNode
}

/**
 * Marco de las páginas de acceso (login, recuperar y restablecer contraseña): foto del salón al costado
 * en escritorio y de fondo en móvil, con el formulario a la derecha.
 */
export function AuthShell({ title, description, children }: IAuthShellProps) {
  return (
    <div className={styles.page}>
      <aside className={styles.visual}>
        <img
          src={salon1600}
          srcSet={`${salon900} 900w, ${salon1600} 1600w`}
          sizes="(min-width: 1024px) 55vw, 100vw"
          alt=""
          className={styles.image}
          decoding="async"
          fetchPriority="high"
        />
        <div className={styles.veil} aria-hidden="true" />
        <div className={styles.visualContent}>
          <Wordmark tone="marfil" className={styles.visualWordmark} />
          <div className={styles.visualCopy}>
            <p className={styles.visualKicker}>Panel de organización</p>
            <p className={styles.visualQuote}>Tus quince, a tu ritmo</p>
          </div>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.column}>
          <section className={styles.card} aria-labelledby="auth-title">
            <header className={styles.header}>
              <div className={styles.headingRow}>
                <AppIcon className={styles.icon} />
                <h1 id="auth-title" className={styles.title}>
                  {title}
                </h1>
              </div>
              {description && <p className={styles.description}>{description}</p>}
            </header>
            {children}
          </section>

          <footer className={styles.footer}>
            <Wordmark tone="marfil" className={styles.wordmark} />
            <p className={styles.tagline}>Panel de organización</p>
          </footer>
        </div>
      </main>
    </div>
  )
}
