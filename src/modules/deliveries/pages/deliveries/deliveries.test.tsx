import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { DeliveriesPage } from './deliveries'

describe('DeliveriesPage', () => {
  it('muestra el historial y filtra los fallidos', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    expect(await screen.findByText('3 registros · 1 fallidos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Fallidos' }))

    expect(screen.getByText('[131026] Número inválido')).toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()
  })

  it('el envío masivo pide confirmación y muestra el resumen', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    await user.click(screen.getByRole('button', { name: 'Enviar por WhatsApp a pendientes' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Enviar la invitación por WhatsApp a todos los participantes que aún no la recibieron?',
    )

    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('1 envío(s) fallaron')).toBeInTheDocument()
    expect(screen.getByText(/Sin número/)).toBeInTheDocument()
  })
})
