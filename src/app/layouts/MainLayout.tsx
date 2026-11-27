import { Outlet, useLocation } from 'react-router'

import { AppErrorBoundary } from '@/app/providers/AppErrorBoundary'

import { mainLayoutStyles as styles } from './MainLayout.styles'

export function MainLayout() {
  const { pathname } = useLocation()

  return (
    <div className={styles.root}>
      <main className={styles.main}>
        {/* Un error en una página no tumba el layout; al cambiar de ruta se reinicia. */}
        <AppErrorBoundary resetKeys={[pathname]}>
          <Outlet />
        </AppErrorBoundary>
      </main>
    </div>
  )
}
