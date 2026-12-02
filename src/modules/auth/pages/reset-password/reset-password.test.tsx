import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import { createTestSession, TEST_INVITATION_TOKEN, TEST_RESET_TOKEN } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { AUTH_ROUTES } from '../../constants/auth.routes'
import { useAuthSessionStore } from '../../stores/auth.store'
import { LoginPage } from '../login'
import { ResetPasswordPage } from './reset-password'

function renderPage(token = TEST_RESET_TOKEN) {
  return renderWithProviders(
    <Routes>
      <Route path={AUTH_ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
      <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
      <Route path={AUTH_ROUTES.FORGOT_PASSWORD} element={<p>Recuperar</p>} />
    </Routes>,
    { initialEntries: [`/restablecer/${token}`] },
  )
}

describe('ResetPasswordPage', () => {
  it('con una invitación pide crear la contraseña, muestra el usuario y avisa en el login', async () => {
    const { user } = renderPage(TEST_INVITATION_TOKEN)

    expect(await screen.findByRole('heading', { name: 'Crea tu contraseña' })).toBeInTheDocument()
    expect(screen.getByText('lucia')).toBeInTheDocument()
    expect(screen.queryByText(/se cerrarán las sesiones/)).not.toBeInTheDocument()

    await user.type(screen.getByLabelText('Contraseña nueva'), 'NuevaClave123')
    await user.type(screen.getByLabelText('Repite la contraseña'), 'NuevaClave123{Enter}')

    expect(
      await screen.findByText(
        'Tu contraseña quedó lista. Ya puedes iniciar sesión con tu usuario.',
      ),
    ).toBeInTheDocument()
  })

  it('sin `tipo` (backend anterior) se trata como recuperación', async () => {
    server.use(
      http.post(`${env.VITE_API_URL}/auth/password/validar`, () =>
        HttpResponse.json({ valido: true }),
      ),
    )
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'Crea tu contraseña nueva' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Tu usuario/)).not.toBeInTheDocument()
  })

  it('con un enlace vencido ofrece pedir otro', async () => {
    const { user } = renderPage('vencido')

    expect(await screen.findByRole('heading', { name: 'El enlace venció' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pedir un enlace nuevo' }))
    expect(await screen.findByText('Recuperar')).toBeInTheDocument()
  })

  it('valida que las contraseñas coincidan', async () => {
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('Contraseña nueva'), 'NuevaClave123')
    await user.type(screen.getByLabelText('Repite la contraseña'), 'OtraClave123{Enter}')

    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument()
  })

  it('muestra en el campo las reglas que el backend rechaza y deja corregir', async () => {
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('Contraseña nueva'), 'corta')
    await user.type(screen.getByLabelText('Repite la contraseña'), 'corta{Enter}')

    expect(
      await screen.findByText('La contraseña debe tener al menos 8 caracteres.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña nueva')).toHaveAttribute('aria-invalid', 'true')
    // El enlace sigue sirviendo: no hay aviso general, solo el error del campo.
    expect(screen.queryByText('La contraseña no es válida.')).not.toBeInTheDocument()
  })

  it('al guardar lleva al login con aviso de éxito', async () => {
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('Contraseña nueva'), 'NuevaClave123')
    await user.type(screen.getByLabelText('Repite la contraseña'), 'NuevaClave123{Enter}')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText(/Actualizamos tu contraseña/)).toBeInTheDocument()
  })

  it('con una sesión abierta también funciona y, al guardar, la cierra sin "sesión expirada"', async () => {
    useAuthSessionStore.getState().login(createTestSession())
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('Contraseña nueva'), 'NuevaClave123')
    await user.type(screen.getByLabelText('Repite la contraseña'), 'NuevaClave123{Enter}')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText(/Actualizamos tu contraseña/)).toBeInTheDocument()
    expect(screen.queryByText(/Tu sesión expiró/)).not.toBeInTheDocument()
    const state = useAuthSessionStore.getState()
    expect(state.token).toBeNull()
    expect(state.logoutReason).toBeNull()
  })

  it('si el enlace vence al guardar muestra el aviso de enlace vencido', async () => {
    server.use(
      http.post(`${env.VITE_API_URL}/auth/password/restablecer`, () =>
        HttpResponse.json(
          { error: 'El enlace venció o ya se usó.', motivo: 'enlace_vencido' },
          { status: 410 },
        ),
      ),
    )
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('Contraseña nueva'), 'NuevaClave123')
    await user.type(screen.getByLabelText('Repite la contraseña'), 'NuevaClave123{Enter}')

    expect(await screen.findByRole('heading', { name: 'El enlace venció' })).toBeInTheDocument()
  })
})
