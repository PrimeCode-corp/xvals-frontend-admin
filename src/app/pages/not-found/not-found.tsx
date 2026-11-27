import { Link } from 'react-router'

import { notFoundStyles as styles } from './not-found.styles'

export function NotFoundPage() {
  return (
    <section className={styles.page}>
      <h1 className={styles.title}>404</h1>
      <p className={styles.message}>Página no encontrada</p>
      <Link to="/" className={styles.link}>
        Volver al inicio
      </Link>
    </section>
  )
}
