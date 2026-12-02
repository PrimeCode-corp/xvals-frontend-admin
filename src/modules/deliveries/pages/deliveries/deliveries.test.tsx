import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { DeliveriesPage } from './deliveries'

describe('DeliveriesPage', () => {
  // El envío masivo exige `deliveries.send`: rol conocido desde el inicio.
  beforeEach(() => loginAs('superadmin'))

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
      '¿Enviar la invitación por WhatsApp solo a los pendientes (sin respuesta) entre los participantes, incluso a quienes ya la recibieron?',
    )

    // Aviso previo: Bruno (pendiente) tiene la invitación bloqueada por datos incompletos
    expect(
      await screen.findByText(
        '1 participante tiene la invitación bloqueada por datos incompletos y se omitirá.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('1 envío(s) fallaron')).toBeInTheDocument()
    expect(screen.getByText(/Sin número/)).toBeInTheDocument()
    expect(screen.getByText('3 omitidos sin celular.')).toBeInTheDocument()
    expect(screen.getByText('1 omitido (datos incompletos).')).toBeInTheDocument()
  })

  it('el envío masivo refleja los filtros en el botón y en la confirmación', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    await user.click(screen.getByRole('radio', { name: /Correo/ }))
    await user.click(screen.getByRole('radio', { name: /Todos/ }))
    await user.click(
      screen.getByRole('checkbox', { name: /Omitir a quienes ya la recibieron por este canal/ }),
    )
    await user.click(screen.getByRole('button', { name: 'Enviar por Correo a todos' }))

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Enviar la invitación por Correo a todos los participantes con correo que aún no la recibieron?',
    )
  })
})

describe('DeliveriesPage · cliente', () => {
  it('ve el historial en solo lectura, sin envío masivo', async () => {
    loginAs('cliente')
    renderWithProviders(<DeliveriesPage />)

    expect(await screen.findByText('3 registros · 1 fallidos')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Enviar por/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Envío masivo')).not.toBeInTheDocument()
  })
})
