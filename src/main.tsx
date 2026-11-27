import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './index.css'

const rootElement = document.getElementById('root')!

/** Muestra en pantalla un error que impide arrancar (p. ej. variables de entorno inválidas). */
function renderStartupError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  const container = document.createElement('div')
  container.className = 'mx-auto flex max-w-2xl flex-col gap-3 p-8'
  const title = document.createElement('h1')
  title.className = 'text-xl font-semibold text-destructive'
  title.textContent = 'No se pudo iniciar la aplicación'
  const details = document.createElement('pre')
  details.className = 'rounded-lg bg-muted p-4 text-sm whitespace-pre-wrap'
  details.textContent = message
  container.append(title, details)
  rootElement.replaceChildren(container)
}

// La app se carga después de este archivo para poder mostrar los errores de arranque:
// `env` se valida al importar `@/app/App`, y si falla, se muestra el motivo.
import('@/app/App')
  .then(({ App }) => {
    createRoot(rootElement).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
  .catch((error: unknown) => {
    console.error(error)
    renderStartupError(error)
  })
