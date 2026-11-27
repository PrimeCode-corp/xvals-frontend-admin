import { QueryErrorResetBoundary } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary'

import { getErrorMessage } from '@/shared/api-client'
import { Button } from '@/shared/components/ui/button'

import { appErrorBoundaryStyles as styles } from './AppErrorBoundary.styles'

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div role="alert" className={styles.fallback}>
      <h2 className={styles.title}>Algo salió mal</h2>
      <p className={styles.message}>{getErrorMessage(error)}</p>
      <Button onClick={() => resetErrorBoundary()}>Reintentar</Button>
    </div>
  )
}

interface IAppErrorBoundaryProps {
  children: ReactNode
  /** Si cambia alguno de estos valores, el boundary se reinicia (p. ej. la ruta actual). */
  resetKeys?: unknown[]
}

/** Captura errores de render. "Reintentar" reinicia también las queries con error. */
export function AppErrorBoundary({ children, resetKeys }: IAppErrorBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary FallbackComponent={ErrorFallback} onReset={reset} resetKeys={resetKeys}>
          {children}
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  )
}
