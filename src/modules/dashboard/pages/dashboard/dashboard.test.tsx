import { act, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { settingsKeys } from '@/modules/settings'
import {
  cancelledParticipantsHandler,
  clientStatusHandler,
  settingsHandlerWith,
} from '@/test/msw/handlers'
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

  it('los cancelados no cuentan en totales, pases, porcentajes ni envíos', async () => {
    server.use(cancelledParticipantsHandler)
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    // Ana cancelada: quedan Bruno (pendiente, 1 pase) y Carla (no asistirá, 3 pases)
    expect(await screen.findByText('1 de 2 respondieron')).toBeInTheDocument()
    expect(screen.getByText('4 pases asignados')).toBeInTheDocument()
    expect(screen.getByText('Pendientes: 1 (50%)')).toBeInTheDocument()
    // El WhatsApp leído de Ana no suma (el primer bloque de envíos es WhatsApp)
    expect(screen.getAllByText('Enviados')[0].parentElement).toHaveTextContent('Enviados0')
  })
})

describe('DashboardPage · evento', () => {
  it('nombra el evento por la quinceañera de la configuración', async () => {
    server.use(settingsHandlerWith({ nombre_quinceanera: 'Valentina Ríos' }))
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    expect(
      await screen.findByText(
        'Estado de confirmaciones, envíos y servicios para los XV de Valentina.',
      ),
    ).toBeInTheDocument()
  })

  // "…para el evento." es también el texto mientras carga: se parte de un nombre ya aplicado y se
  // espera la transición, que solo ocurre al aplicarse la respuesta sin nombre.
  it('sin nombre de la quinceañera, habla del evento en genérico', async () => {
    server.use(settingsHandlerWith({ nombre_quinceanera: 'Valentina Ríos' }))
    loginAs('superadmin')
    const { queryClient } = renderWithProviders(<DashboardPage />)
    const withName = 'Estado de confirmaciones, envíos y servicios para los XV de Valentina.'
    expect(await screen.findByText(withName)).toBeInTheDocument()

    server.use(settingsHandlerWith({ nombre_quinceanera: null }))
    await act(() => queryClient.invalidateQueries({ queryKey: settingsKeys.detail() }))

    expect(
      await screen.findByText('Estado de confirmaciones, envíos y servicios para el evento.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(withName)).not.toBeInTheDocument()
    expect(screen.queryByText(/Amanda/)).not.toBeInTheDocument()
  })
})
