import { Outlet, useLocation } from 'react-router'

import { AppErrorBoundary } from '@/app/providers/AppErrorBoundary'
import { AssistantLauncher } from '@/modules/assistant'
import { SidebarInset, SidebarProvider } from '@/shared/components/ui/sidebar'

import { AppSidebar } from './components/AppSidebar'
import { AppTopbar } from './components/AppTopbar'
import { mainLayoutStyles as styles } from './MainLayout.styles'
import { readSidebarOpen } from './navigation'

export function MainLayout() {
  const { pathname } = useLocation()

  return (
    <SidebarProvider defaultOpen={readSidebarOpen()} className={styles.root}>
      <AppSidebar />
      <SidebarInset className={styles.content}>
        <AppTopbar />
        <div className={styles.main}>
          {/* Un error en una página no tumba el layout; al cambiar de ruta se reinicia. */}
          <AppErrorBoundary resetKeys={[pathname]}>
            <Outlet />
          </AppErrorBoundary>
        </div>
      </SidebarInset>
      <AssistantLauncher />
    </SidebarProvider>
  )
}
