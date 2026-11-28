import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { InvitationPage } from './invitation'

function renderInvitation(token: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/i/:token" element={<InvitationPage />} />
    </Routes>,
    { initialEntries: [`/i/${token}`] },
  )
}

describe('InvitationPage', () => {
  it('con un enlace inválido muestra el aviso de invitación no encontrada', async () => {
    renderInvitation('no-existe')

    expect(await screen.findByText('Invitación no encontrada')).toBeInTheDocument()
  })

  it('confirmar sin completar los datos muestra los errores', async () => {
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    await user.click(screen.getByRole('button', { name: 'Confirmar asistencia' }))

    expect(await screen.findByText('Ingresa un DNI válido de 8 dígitos.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu fecha de nacimiento.')).toBeInTheDocument()
    expect(
      screen.getByText('Debes aceptar el tratamiento de datos para confirmar.'),
    ).toBeInTheDocument()
  })

  it('confirma la asistencia con los datos completos', async () => {
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    await user.type(screen.getByLabelText('DNI *'), '12ab345678')
    expect(screen.getByLabelText('DNI *')).toHaveValue('12345678')
    await user.type(screen.getByLabelText('Fecha de nacimiento *'), '2000-05-10')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Confirmar asistencia' }))

    expect(
      await screen.findByText(
        '¡Tu asistencia ha sido confirmada con éxito! Te esperamos con mucha alegría.',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Confirmado').length).toBeGreaterThan(0)
  })

  it('"No podré asistir" responde sin pedir los datos', async () => {
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    await user.click(screen.getByRole('button', { name: 'No podré asistir' }))

    expect(
      await screen.findByText(
        'Hemos registrado que no podrás asistir. ¡Muchas gracias por avisarnos!',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Ingresa un DNI válido de 8 dígitos.')).not.toBeInTheDocument()
  })
})
