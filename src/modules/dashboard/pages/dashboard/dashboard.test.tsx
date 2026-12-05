import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { clientStatusHandler } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { DashboardPage } from './dashboard'

/** Tarjeta "Estado del sistema". */
async function findStatusCard() {
  const title = await screen.findByText('Estado del sistema')
  const card = title.closest<HTMLElement>('[data-slot=card]')
  if (!card) throw new Error('No se encontró la tarjeta de estado')
  return within(card)
}

describe('DashboardPage', () => {
  it('superadministrador: estado con detalles y accesos rápidos', async () => {
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    const status = await findStatusCard()
    expect(await status.findByText('Plantilla: invitacion_quince')).toBeInTheDocument()
    expect(status.getByText('invitaciones@example.com')).toBeInTheDocument()
    expect(screen.getByText('Accesos rápidos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gestionar invitados' })).toBeInTheDocument()
  })

  it('cliente: resumen y estado general sin identificadores ni acciones que escriban', async () => {
    server.use(clientStatusHandler)
    loginAs('cliente')
    renderWithProviders(<DashboardPage />)

    const status = await findStatusCard()
    expect(await status.findByText('Verificado')).toBeInTheDocument()
    expect(status.getByText('Configurado')).toBeInTheDocument()
    expect(status.getByText('Operativo')).toBeInTheDocument()
    expect(status.queryByText(/Plantilla|Remitente|null|·/)).not.toBeInTheDocument()

    expect(screen.getByText('Invitados')).toBeInTheDocument()
    expect(screen.queryByText('Accesos rápidos')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver invitados' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gestionar invitados' })).not.toBeInTheDocument()
  })
})
