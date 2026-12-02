import { screen, waitFor } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import {
  loginInvalidCredentialsHandler,
  loginRateLimitedHandler,
  loginTwoFactorHandler,
  loginTwoFactorHandlerWith,
  resendTwoFactorFailedHandler,
  TEST_2FA_CODE,
  TEST_TOKEN,
  verifyTwoFactorExpiredHandler,
  verifyTwoFactorLockedHandler,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { AUTH_ROUTES } from '../../constants/auth.routes'
import { useAuthSessionStore } from '../../stores/auth.store'
import { LoginPage } from './login'

type InitialEntry = string | { pathname: string; state?: unknown }

function renderLogin(entry: InitialEntry = AUTH_ROUTES.LOGIN) {
  return renderWithProviders(
    <Routes>
      <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
      <Route path="/" element={<p>Inicio</p>} />
      <Route path="/participantes" element={<p>Participantes</p>} />
      <Route path={AUTH_ROUTES.FORGOT_PASSWORD} element={<p>Recuperar</p>} />
    </Routes>,
    { initialEntries: [entry] },
  )
}

async function submitCredentials(user: ReturnType<typeof renderLogin>['user']) {
  await user.type(screen.getByLabelText('Usuario'), 'ana')
  await user.type(screen.getByLabelText('Contraseña'), 'secreto')
  await user.click(screen.getByRole('button', { name: 'Ingresar' }))
}

describe('LoginPage', () => {
  it('enfoca el usuario al entrar y enlaza a recuperar la contraseña', async () => {
    const { user } = renderLogin()

    expect(screen.getByLabelText('Usuario')).toHaveFocus()
    await user.click(screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }))
    expect(await screen.findByText('Recuperar')).toBeInTheDocument()
  })

  it('al enviar vacío muestra los errores de validación', async () => {
    const { user } = renderLogin()

    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('El usuario es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña es obligatoria')).toBeInTheDocument()
    expect(screen.getByLabelText('Usuario')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Usuario')).toHaveFocus()
  })

  it('el botón del ojo muestra y oculta la contraseña', async () => {
    const { user } = renderLogin()
    const password = screen.getByLabelText('Contraseña')
    const toggle = screen.getByRole('button', { name: 'Mostrar contraseña' })

    expect(password).toHaveAttribute('type', 'password')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(password).toHaveAttribute('type', 'text')
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
  })

  it('con credenciales válidas (Enter) inicia sesión y redirige', async () => {
    const { user } = renderLogin()

    await user.type(screen.getByLabelText('Usuario'), 'ana')
    await user.type(screen.getByLabelText('Contraseña'), 'secreto{Enter}')

    expect(await screen.findByText('Inicio')).toBeInTheDocument()
    expect(useAuthSessionStore.getState().token).toBe(TEST_TOKEN)
  })

  it('con credenciales incorrectas muestra el error en el formulario', async () => {
    server.use(loginInvalidCredentialsHandler(4))
    const { user } = renderLogin()

    await submitCredentials(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Usuario o contraseña incorrectos.')
    // Con 4 intentos aún no se avisa.
    expect(alert).not.toHaveTextContent(/intento/)
    expect(useAuthSessionStore.getState().token).toBeNull()
  })

  it('cuando quedan pocos intentos lo avisa', async () => {
    server.use(loginInvalidCredentialsHandler(2))
    const { user } = renderLogin()

    await submitCredentials(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Te quedan 2 intentos antes de que la cuenta se bloquee temporalmente.',
    )
  })

  it('con la cuenta bloqueada muestra la cuenta regresiva y deshabilita el botón', async () => {
    server.use(loginRateLimitedHandler('cuenta_bloqueada', 300))
    const { user } = renderLogin()

    await submitCredentials(user)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Cuenta bloqueada temporalmente')
    expect(alert).toHaveTextContent(/5:00|4:59/)
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeDisabled()
  })

  it('con demasiadas solicitudes avisa y reactiva el botón al terminar la espera', async () => {
    server.use(loginRateLimitedHandler('demasiadas_solicitudes', 1))
    const { user } = renderLogin()

    await submitCredentials(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos')
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeDisabled()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ingresar' })).toBeEnabled(), {
      timeout: 2500,
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('tras una sesión expirada lo explica', () => {
    useAuthSessionStore.getState().logout('expired')
    renderLogin()

    expect(screen.getByText('Tu sesión expiró. Vuelve a iniciar sesión.')).toBeInTheDocument()
  })

  it('tras restablecer la contraseña muestra el aviso de éxito', () => {
    renderLogin({ pathname: AUTH_ROUTES.LOGIN, state: { notice: 'password-reset' } })

    expect(screen.getByText(/Actualizamos tu contraseña/)).toBeInTheDocument()
  })
})

describe('LoginPage con 2FA', () => {
  const fromParticipants = {
    pathname: AUTH_ROUTES.LOGIN,
    state: { from: { pathname: '/participantes', search: '', hash: '' } },
  }

  it('pide el código, lo verifica y vuelve a la ruta de origen', async () => {
    server.use(loginTwoFactorHandler)
    const { user } = renderLogin(fromParticipants)

    await submitCredentials(user)

    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument()
    expect(screen.getByText('an***@example.com')).toBeInTheDocument()
    const code = screen.getByLabelText('Código de verificación')
    expect(code).toHaveFocus()
    expect(code).toHaveAttribute('autocomplete', 'one-time-code')
    expect(screen.getByRole('button', { name: /Reenviar código en/ })).toBeDisabled()

    // Pegar el código con espacios: se queda con los dígitos.
    await user.click(code)
    await user.paste('123 456')
    expect(code).toHaveValue(TEST_2FA_CODE)
    await user.click(screen.getByRole('button', { name: 'Verificar código' }))

    expect(await screen.findByText('Participantes')).toBeInTheDocument()
    expect(useAuthSessionStore.getState().token).toBe(TEST_TOKEN)
  })

  it('con un código incorrecto lo marca en el campo con los intentos que quedan', async () => {
    server.use(loginTwoFactorHandler)
    const { user } = renderLogin()

    await submitCredentials(user)
    await user.type(await screen.findByLabelText('Código de verificación'), '000000{Enter}')

    expect(
      await screen.findByText('El código no es correcto. Te quedan 2 intentos.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Código de verificación')).toHaveAttribute('aria-invalid', 'true')
    expect(useAuthSessionStore.getState().token).toBeNull()
  })

  it('si el desafío venció vuelve al usuario y contraseña con aviso', async () => {
    server.use(loginTwoFactorHandler, verifyTwoFactorExpiredHandler)
    const { user } = renderLogin()

    await submitCredentials(user)
    await user.type(await screen.findByLabelText('Código de verificación'), '000000{Enter}')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText('El código venció.')).toBeInTheDocument()
    // Conserva el usuario y enfoca la contraseña.
    expect(screen.getByLabelText('Usuario')).toHaveValue('ana')
    expect(screen.getByLabelText('Contraseña')).toHaveFocus()
  })

  it('si el código bloquea la cuenta vuelve al primer paso con la cuenta regresiva', async () => {
    server.use(loginTwoFactorHandler, verifyTwoFactorLockedHandler)
    const { user } = renderLogin()

    await submitCredentials(user)
    await user.type(await screen.findByLabelText('Código de verificación'), '000000{Enter}')

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Cuenta bloqueada temporalmente')
    expect(alert).toHaveTextContent(/10:00|9:59/)
    expect(screen.getByRole('button', { name: 'Ingresar' })).toBeDisabled()
  })

  it('reenviar el código reinicia la espera', async () => {
    server.use(loginTwoFactorHandlerWith({ reenviar_en: 0 }))
    const { user } = renderLogin()

    await submitCredentials(user)
    await user.click(await screen.findByRole('button', { name: 'Reenviar código' }))

    expect(
      await screen.findByRole('button', { name: /Reenviar código en 0:(30|29)/ }),
    ).toBeDisabled()
  })

  it('si el reenvío falla (502) el desafío se anula y vuelve al primer paso', async () => {
    server.use(loginTwoFactorHandlerWith({ reenviar_en: 0 }), resendTwoFactorFailedHandler)
    const { user } = renderLogin()

    await submitCredentials(user)
    await user.click(await screen.findByRole('button', { name: 'Reenviar código' }))

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByText('No pudimos enviar el código.')).toBeInTheDocument()
  })

  it('"Volver" regresa al primer paso', async () => {
    server.use(loginTwoFactorHandler)
    const { user } = renderLogin()

    await submitCredentials(user)
    await user.click(await screen.findByRole('button', { name: 'Volver' }))

    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
  })
})
