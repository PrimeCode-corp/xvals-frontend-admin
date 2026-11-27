import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { AppErrorBoundary } from './AppErrorBoundary'

let shouldThrow = true

function Bomb() {
  if (shouldThrow) throw new Error('Fallo de render')
  return <p>Contenido recuperado</p>
}

describe('AppErrorBoundary', () => {
  beforeEach(() => {
    shouldThrow = true
    // React registra en consola los errores capturados; se silencian en este test.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('muestra el fallback cuando un hijo lanza un error', () => {
    renderWithProviders(
      <AppErrorBoundary>
        <Bomb />
      </AppErrorBoundary>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Algo salió mal')
    expect(screen.getByText('Fallo de render')).toBeInTheDocument()
  })

  it('"Reintentar" vuelve a renderizar los hijos', async () => {
    const { user } = renderWithProviders(
      <AppErrorBoundary>
        <Bomb />
      </AppErrorBoundary>,
    )

    shouldThrow = false
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(screen.getByText('Contenido recuperado')).toBeInTheDocument()
  })
})
