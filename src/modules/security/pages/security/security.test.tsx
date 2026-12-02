import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

import { Toaster } from '@/shared/components/ui/sonner'
import { env } from '@/shared/constants/env'
import {
  accountHandlerWith,
  accountRateLimitedHandler,
  confirmTwoFactorExpiredHandler,
  TEST_2FA_CODE,
  TEST_ACCOUNT,
  TEST_CURRENT_PASSWORD,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { SecurityPage } from './security'

function renderPage() {
  return renderWithProviders(
    <>
      <SecurityPage />
      <Toaster />
    </>,
  )
}

/** Tarjeta de la página por su título. */
async function findCard(title: string) {
  const heading = await screen.findByText(title, { selector: '[data-slot=card-title]' })
  const card = heading.closest<HTMLElement>('[data-slot=card]')
  if (!card) throw new Error(`No se encontró la tarjeta "${title}"`)
  return within(card)
}

describe('SecurityPage · Mis datos', () => {
  it('muestra los datos de la cuenta', async () => {
    renderPage()
    const card = await findCard('Mis datos')

    expect(card.getByText('ana')).toBeInTheDocument()
    expect(card.getByText('Superadministrador')).toBeInTheDocument()
    expect(card.getByLabelText('Nombres')).toHaveValue('Ana')
    expect(card.getByLabelText('Correo')).toHaveValue(TEST_ACCOUNT.email)
    // Sin cambios no hay nada que guardar ni se pide la contraseña.
    expect(card.getByRole('button', { name: 'Guardar datos' })).toBeDisabled()
    expect(card.queryByLabelText('Contraseña actual')).not.toBeInTheDocument()
  })

  it('edita los nombres', async () => {
    const { user } = renderPage()
    const card = await findCard('Mis datos')

    await user.clear(card.getByLabelText('Nombres'))
    await user.type(card.getByLabelText('Nombres'), 'Ana María')
    await user.click(card.getByRole('button', { name: 'Guardar datos' }))

    expect(await screen.findByText('Guardamos tus datos.')).toBeInTheDocument()
    expect(card.getByLabelText('Nombres')).toHaveValue('Ana María')
    expect(card.getByRole('button', { name: 'Guardar datos' })).toBeDisabled()
  })

  it('cambiar el correo pide la contraseña actual y muestra los intentos que quedan', async () => {
    const { user } = renderPage()
    const card = await findCard('Mis datos')

    await user.clear(card.getByLabelText('Correo'))
    await user.type(card.getByLabelText('Correo'), 'nuevo@example.com')
    await user.click(card.getByRole('button', { name: 'Guardar datos' }))

    expect(
      await card.findByText('Ingresa tu contraseña actual para cambiar el correo'),
    ).toBeInTheDocument()

    await user.type(card.getByLabelText('Contraseña actual'), 'incorrecta')
    await user.click(card.getByRole('button', { name: 'Guardar datos' }))

    expect(
      await card.findByText('La contraseña actual no es correcta. Te quedan 2 intentos.'),
    ).toBeInTheDocument()
    expect(card.getByLabelText('Contraseña actual')).toHaveAttribute('aria-invalid', 'true')
  })

  it('el correo con otras mayúsculas no cuenta como cambio', async () => {
    const { user } = renderPage()
    const card = await findCard('Mis datos')

    await user.clear(card.getByLabelText('Correo'))
    await user.type(card.getByLabelText('Correo'), 'ANA@example.com')

    expect(card.queryByLabelText('Contraseña actual')).not.toBeInTheDocument()
  })

  it('no deja vaciar el correo', async () => {
    const { user } = renderPage()
    const card = await findCard('Mis datos')

    await user.clear(card.getByLabelText('Correo'))
    await user.click(card.getByRole('button', { name: 'Guardar datos' }))

    expect(await card.findByText('El correo no puede quedar vacío')).toBeInTheDocument()
  })

  it('con dos pasos activo el correo va en solo lectura y se guardan los nombres', async () => {
    server.use(accountHandlerWith({ dos_pasos: { ...TEST_ACCOUNT.dos_pasos, activo: true } }))
    const { user } = renderPage()
    const card = await findCard('Mis datos')

    expect(card.getByLabelText('Correo')).toHaveAttribute('readonly')
    expect(card.getByText(/primero desactiva la verificación en dos pasos/)).toBeInTheDocument()

    await user.type(card.getByLabelText('Apellidos'), ' Ruiz')
    expect(card.queryByLabelText('Contraseña actual')).not.toBeInTheDocument()
    await user.click(card.getByRole('button', { name: 'Guardar datos' }))

    // Guardado: el formulario vuelve a quedar sin cambios pendientes.
    await waitFor(() => expect(card.getByRole('button', { name: 'Guardar datos' })).toBeDisabled())
    expect(card.getByLabelText('Apellidos')).toHaveValue('Pérez Ruiz')
  })

  it('con dos pasos obligatorio pide a otro administrador cambiar el correo', async () => {
    server.use(
      accountHandlerWith({
        dos_pasos: { ...TEST_ACCOUNT.dos_pasos, activo: true, obligatorio: true },
      }),
    )
    renderPage()
    const card = await findCard('Mis datos')

    expect(card.getByText(/pide a otro administrador que actualice tu correo/)).toBeInTheDocument()
  })

  it('marca el correo si ya lo usa otro usuario', async () => {
    const { user } = renderPage()
    const card = await findCard('Mis datos')

    await user.clear(card.getByLabelText('Correo'))
    await user.type(card.getByLabelText('Correo'), 'usado@example.com')
    await user.type(card.getByLabelText('Contraseña actual'), TEST_CURRENT_PASSWORD)
    await user.click(card.getByRole('button', { name: 'Guardar datos' }))

    expect(await card.findByText('Ese correo ya lo usa otro usuario.')).toBeInTheDocument()
  })
})

describe('SecurityPage · Contraseña', () => {
  async function fillPassword(
    user: ReturnType<typeof renderPage>['user'],
    actual: string,
    nueva: string,
  ) {
    const card = await findCard('Contraseña')
    await user.type(card.getByLabelText('Contraseña actual'), actual)
    await user.type(card.getByLabelText('Contraseña nueva'), nueva)
    await user.type(card.getByLabelText('Repite la contraseña nueva'), nueva)
    await user.click(card.getByRole('button', { name: 'Cambiar contraseña' }))
    return card
  }

  it('la cambia y avisa cuántas otras sesiones se cerraron', async () => {
    const { user } = renderPage()

    const card = await fillPassword(user, TEST_CURRENT_PASSWORD, 'NuevaClave123')

    expect(await screen.findByText('Tu contraseña se actualizó.')).toBeInTheDocument()
    expect(screen.getByText('Cerramos 2 sesiones en otros dispositivos.')).toBeInTheDocument()
    expect(card.getByLabelText('Contraseña actual')).toHaveValue('')
  })

  it('marca la contraseña actual incorrecta con los intentos que quedan', async () => {
    const { user } = renderPage()

    const card = await fillPassword(user, 'incorrecta', 'NuevaClave123')

    expect(
      await card.findByText('La contraseña actual no es correcta. Te quedan 2 intentos.'),
    ).toBeInTheDocument()
  })

  it('la nueva debe ser distinta de la actual', async () => {
    const { user } = renderPage()

    const card = await fillPassword(user, TEST_CURRENT_PASSWORD, TEST_CURRENT_PASSWORD)

    expect(
      await card.findByText('La contraseña nueva debe ser distinta de la actual'),
    ).toBeInTheDocument()
  })

  it('marca la contraseña nueva que el backend rechaza', async () => {
    const { user } = renderPage()

    const card = await fillPassword(user, TEST_CURRENT_PASSWORD, 'corta')

    expect(
      await card.findByText('La contraseña debe tener al menos 8 caracteres.'),
    ).toBeInTheDocument()
  })

  it('tras demasiados intentos muestra la espera y bloquea el envío', async () => {
    server.use(accountRateLimitedHandler('post', '/cuenta/password/'))
    const { user } = renderPage()

    const card = await fillPassword(user, TEST_CURRENT_PASSWORD, 'NuevaClave123')

    expect(await card.findByText('Demasiados intentos')).toBeInTheDocument()
    expect(card.getByText(/10:00|9:59/)).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Cambiar contraseña' })).toBeDisabled()
  })
})

describe('SecurityPage · Verificación en dos pasos', () => {
  async function startActivation(user: ReturnType<typeof renderPage>['user']) {
    const card = await findCard('Verificación en dos pasos')
    expect(card.getByText('Inactiva')).toBeInTheDocument()
    await user.click(card.getByRole('button', { name: 'Activar verificación' }))
    await card.findByLabelText('Código de verificación')
    return card
  }

  it('la activa con el código del correo', async () => {
    const { user } = renderPage()
    const card = await startActivation(user)

    expect(card.getByText('an***@example.com')).toBeInTheDocument()
    expect(card.getByRole('button', { name: /Reenviar código en/ })).toBeDisabled()
    await user.click(card.getByLabelText('Código de verificación'))
    await user.paste('123 456')
    expect(card.getByLabelText('Código de verificación')).toHaveValue(TEST_2FA_CODE)
    await user.click(card.getByRole('button', { name: 'Activar' }))

    expect(await screen.findByText('Activaste la verificación en dos pasos.')).toBeInTheDocument()
    expect(await card.findByText('Activa')).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Desactivar' })).toBeInTheDocument()
  })

  it('con un código incorrecto lo marca en el campo', async () => {
    const { user } = renderPage()
    const card = await startActivation(user)

    await user.type(card.getByLabelText('Código de verificación'), '000000{Enter}')

    expect(
      await card.findByText('El código no es correcto. Te quedan 2 intentos.'),
    ).toBeInTheDocument()
  })

  it('si el código venció pide uno nuevo y deja reenviarlo', async () => {
    server.use(confirmTwoFactorExpiredHandler)
    const { user } = renderPage()
    const card = await startActivation(user)

    await user.type(card.getByLabelText('Código de verificación'), '000000{Enter}')

    expect(await card.findByText('El código venció. Pide un código nuevo.')).toBeInTheDocument()
    expect(card.getByRole('button', { name: 'Reenviar código' })).toBeEnabled()
  })

  it('la desactiva confirmando con la contraseña', async () => {
    server.use(accountHandlerWith({ dos_pasos: { ...TEST_ACCOUNT.dos_pasos, activo: true } }))
    const { user } = renderPage()
    const card = await findCard('Verificación en dos pasos')

    await user.click(card.getByRole('button', { name: 'Desactivar' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.type(within(dialog).getByLabelText('Contraseña actual'), 'incorrecta')
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }))

    expect(
      await within(dialog).findByText('La contraseña actual no es correcta. Te quedan 2 intentos.'),
    ).toBeInTheDocument()

    await user.clear(within(dialog).getByLabelText('Contraseña actual'))
    await user.type(within(dialog).getByLabelText('Contraseña actual'), TEST_CURRENT_PASSWORD)
    await user.click(within(dialog).getByRole('button', { name: 'Desactivar' }))

    expect(
      await screen.findByText('Desactivaste la verificación en dos pasos.'),
    ).toBeInTheDocument()
    expect(await card.findByText('Inactiva')).toBeInTheDocument()
  })

  it('si es obligatoria no ofrece desactivarla', async () => {
    server.use(
      accountHandlerWith({
        dos_pasos: { ...TEST_ACCOUNT.dos_pasos, activo: true, obligatorio: true },
      }),
    )
    renderPage()
    const card = await findCard('Verificación en dos pasos')

    expect(card.getByText('Obligatoria por la organización')).toBeInTheDocument()
    expect(card.getByText(/no se puede desactivar/)).toBeInTheDocument()
    expect(card.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument()
  })

  it('sin correo explica que primero hay que registrarlo', async () => {
    server.use(
      accountHandlerWith({
        email: '',
        dos_pasos: { ...TEST_ACCOUNT.dos_pasos, disponible: false, destino: null },
      }),
    )
    renderPage()
    const card = await findCard('Verificación en dos pasos')

    expect(card.getByText('Primero registra un correo')).toBeInTheDocument()
    expect(card.queryByRole('button', { name: 'Activar verificación' })).not.toBeInTheDocument()
  })
})

describe('SecurityPage · Sesiones activas', () => {
  it('lista las sesiones y marca la actual', async () => {
    renderPage()
    const card = await findCard('Sesiones activas')

    const items = await card.findAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText('Chrome en Windows')).toBeInTheDocument()
    expect(within(items[0]).getByText('Esta sesión')).toBeInTheDocument()
    expect(within(items[0]).queryByRole('button')).not.toBeInTheDocument()
    expect(within(items[1]).getByText('IP desconocida')).toBeInTheDocument()
  })

  it('cierra una sesión tras confirmar', async () => {
    const { user } = renderPage()
    const card = await findCard('Sesiones activas')

    await user.click(
      await card.findByRole('button', { name: 'Cerrar la sesión de Safari en iPhone' }),
    )
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByText('Cerramos la sesión.')).toBeInTheDocument()
  })

  it('si la sesión ya estaba cerrada (404) lo dice sin alarmar', async () => {
    server.use(
      http.delete(`${env.VITE_API_URL}/cuenta/sesiones/:id/`, () =>
        HttpResponse.json({ error: 'No encontrada.' }, { status: 404 }),
      ),
    )
    const { user } = renderPage()
    const card = await findCard('Sesiones activas')

    await user.click(
      await card.findByRole('button', { name: 'Cerrar la sesión de Safari en iPhone' }),
    )
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Cerrar sesión' }),
    )

    expect(await screen.findByText('Esa sesión ya estaba cerrada.')).toBeInTheDocument()
  })

  it('cierra las demás sesiones', async () => {
    const { user } = renderPage()
    const card = await findCard('Sesiones activas')
    await card.findAllByRole('listitem')

    await user.click(card.getByRole('button', { name: 'Cerrar las demás sesiones' }))
    const dialog = await screen.findByRole('alertdialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar las demás' }))

    expect(await screen.findByText('Cerramos 1 sesión.')).toBeInTheDocument()
  })
})
