import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { renderWithProviders } from '@/test/render'

import { AUTH_ROUTES } from '../../constants/auth.routes'
import { ForgotPasswordPage } from './forgot-password'

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path={AUTH_ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={AUTH_ROUTES.LOGIN} element={<p>Login</p>} />
    </Routes>,
    { initialEntries: [AUTH_ROUTES.FORGOT_PASSWORD] },
  )
}

describe('ForgotPasswordPage', () => {
  it('pide el usuario o correo', async () => {
    const { user } = renderPage()

    expect(screen.getByLabelText('Usuario o correo')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(await screen.findByText('Ingresa tu usuario o tu correo')).toBeInTheDocument()
  })

  it('al enviar muestra el mensaje genérico del backend', async () => {
    const { user } = renderPage()

    await user.type(screen.getByLabelText('Usuario o correo'), 'ana@example.com{Enter}')

    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument()
    expect(screen.getByText(/te enviamos un enlace para restablecer/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Volver a iniciar sesión' }))
    expect(await screen.findByText('Login')).toBeInTheDocument()
  })
})
