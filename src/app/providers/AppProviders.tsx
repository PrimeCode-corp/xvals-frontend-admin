import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, type ReactNode, Suspense } from 'react'

import { queryClient } from '@/app/query-client'
import { Toaster } from '@/shared/components/ui/sonner'

import { AppErrorBoundary } from './AppErrorBoundary'
import { connectSession } from './session'

// Conexión api-client ↔ sesión. Se registra al cargar el módulo, antes del primer request.
connectSession()

// Devtools solo en desarrollo: en producción la rama se elimina y el paquete no entra al bundle.
const ReactQueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })),
    )
  : () => null

interface IAppProvidersProps {
  children: ReactNode
}

export function AppProviders({ children }: IAppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AppErrorBoundary>{children}</AppErrorBoundary>
      <Toaster richColors closeButton />
      <Suspense fallback={null}>
        <ReactQueryDevtools initialIsOpen={false} />
      </Suspense>
    </QueryClientProvider>
  )
}
