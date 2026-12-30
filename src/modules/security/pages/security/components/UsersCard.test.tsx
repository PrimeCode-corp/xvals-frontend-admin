import { MutationCache, QueryClient } from '@tanstack/react-query'
import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { toast, Toaster } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'

import { useAuthSessionStore } from '@/modules/auth'
import { getErrorMessage } from '@/shared/api-client'
import { env } from '@/shared/constants/env'
import type { Role } from '@/shared/permissions'
import { TEST_MANAGED_USERS } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { SecurityPage } from '../security'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`

/** Página de Seguridad con toasts y el toast global de errores (como `src/app/query-client.ts`). */
async function renderUsersTab(rol: Role = 'superadmin') {
  loginAs(rol)
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
    mutationCache: new MutationCache({
      onError: (error, _v, _r, mutation) => {
        if (!mutation.meta?.skipErrorToast) toast.error(getErrorMessage(error))
      },
    }),
  })
  const utils = renderWithProviders(
    <>
      <SecurityPage />
      <Toaster />
    </>,
    { queryClient },
  )
  await utils.user.click(await screen.findByRole('tab', { name: 'Usuarios' }))
  const table = await screen.findByRole('table', { name: 'Usuarios' })
  await within(table).findByText('Carlos Ruiz')
  return { ...utils, table: within(table) }
}

type User = Awaited<ReturnType<typeof renderUsersTab>>['user']

async function openActions(user: User, name: string) {
  await user.click(screen.getByRole('button', { name: `Acciones para ${name}` }))
  await screen.findAllByRole('menuitem')
}

async function fillNewUser(user: User, values: { username: string; email: string }) {
  await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
  const dialog = within(await screen.findByRole('dialog'))
  await user.type(dialog.getByLabelText('Usuario'), values.username)
  await user.type(dialog.getByLabelText('Nombres'), 'Nuevo')
  await user.type(dialog.getByLabelText('Apellidos'), 'Usuario')
  await user.type(dialog.getByLabelText('Correo'), values.email)
  return dialog
}

afterEach(() => {
  toast.dismiss()
})

describe('Seguridad · Usuarios (superadministrador)', () => {
  it('lista los usuarios; la fila propia no tiene acciones, solo lleva a Mi cuenta', async () => {
    const { user, table } = await renderUsersTab()

    expect(table.getAllByRole('row')).toHaveLength(TEST_MANAGED_USERS.length + 1)
    expect(table.getByRole('columnheader', { name: 'Creado por' })).toBeInTheDocument()
    expect(table.getByText('Invitado')).toBeInTheDocument()
    expect(table.getByText('Tú')).toBeInTheDocument()
    expect(table.queryByRole('button', { name: 'Acciones para Ana Pérez' })).not.toBeInTheDocument()

    await user.click(table.getByRole('button', { name: 'Mi cuenta' }))
    expect(await screen.findByText('Mis datos')).toBeVisible()
  })

  it('crea un usuario eligiendo el rol y avisa que se envió la invitación', async () => {
    const { user } = await renderUsersTab()

    const dialog = await fillNewUser(user, { username: 'nuevo', email: 'nuevo@example.com' })
    await user.selectOptions(dialog.getByLabelText('Rol'), 'Administrador')
    await user.click(dialog.getByRole('button', { name: 'Crear e invitar' }))

    expect(await screen.findByText('Creamos el usuario nuevo.')).toBeInTheDocument()
    expect(screen.getByText('Le enviamos la invitación a nu***@example.com.')).toBeInTheDocument()
    expect(await screen.findByText('Nuevo Usuario')).toBeInTheDocument()
  })

  it('muestra los roles nuevos y uno desconocido sin romper la lista ni ofrecer el desconocido', async () => {
    const [ana, carlos, lucia, mario] = TEST_MANAGED_USERS
    const extra = { ...mario, id: '5', username: 'eva', name: 'Eva Soto', rol: 'supervisor' }
    server.use(
      http.get(apiUrl('/usuarios/'), () =>
        HttpResponse.json([
          ana,
          carlos,
          { ...lucia, rol: 'planner' },
          { ...mario, rol: 'anfitrion' },
          extra,
        ]),
      ),
    )
    const { user, table } = await renderUsersTab()

    expect(table.getByText('Planner')).toBeInTheDocument()
    expect(table.getByText('Anfitrión')).toBeInTheDocument()
    expect(table.getByText('Rol desconocido')).toBeInTheDocument()

    // Con un rol desconocido no se ofrece cambiarlo
    await openActions(user, 'Eva Soto')
    expect(screen.queryByRole('menuitem', { name: 'Cambiar rol' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    // Se ofrecen los roles que manda la cuenta, con el actual seleccionado
    await openActions(user, 'Lucía Gómez')
    await user.click(screen.getByRole('menuitem', { name: 'Cambiar rol' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByLabelText('Rol')).toHaveDisplayValue('Planner')
    expect(dialog.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Superadministrador',
      'Administrador',
      'Planner',
      'Anfitrión',
    ])
    expect(dialog.getByRole('button', { name: 'Cambiar rol' })).toBeDisabled()
  })

  it('a un cliente se le puede cambiar el rol, pero el suyo ya no se ofrece a otros', async () => {
    const { user } = await renderUsersTab()

    await openActions(user, 'Lucía Gómez')
    await user.click(screen.getByRole('menuitem', { name: 'Cambiar rol' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByLabelText('Rol')).toHaveDisplayValue('Cliente')
    await user.selectOptions(dialog.getByLabelText('Rol'), 'Anfitrión')
    await user.click(dialog.getByRole('button', { name: 'Cambiar rol' }))
    expect(await screen.findByText('Lucía Gómez ahora es Anfitrión.')).toBeInTheDocument()
  })

  it('al crear, ofrece los roles que manda la cuenta; el quinceaños, solo al anfitrión', async () => {
    const { user } = await renderUsersTab()

    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    const dialog = within(await screen.findByRole('dialog'))
    const roles = within(dialog.getByLabelText('Rol')).getAllByRole('option')
    expect(roles.map((o) => o.textContent)).toEqual([
      'Superadministrador',
      'Administrador',
      'Planner',
      'Anfitrión',
    ])
    expect(dialog.getByLabelText('Quinceaños')).toHaveDisplayValue('Ninguno: creará el suyo')
    await user.selectOptions(dialog.getByLabelText('Rol'), 'Planner')
    expect(dialog.queryByLabelText('Quinceaños')).not.toBeInTheDocument()
  })

  it('valida en el cliente y marca el campo que rechaza el backend', async () => {
    const { user } = await renderUsersTab()

    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    const empty = within(await screen.findByRole('dialog'))
    await user.type(empty.getByLabelText('Usuario'), 'con espacio')
    await user.click(empty.getByRole('button', { name: 'Crear e invitar' }))
    expect(await empty.findByText(/Solo letras, números/)).toBeInTheDocument()
    expect(empty.getByText('Ingresa un correo válido')).toBeInTheDocument()

    await user.clear(empty.getByLabelText('Usuario'))
    await user.type(empty.getByLabelText('Usuario'), 'usado')
    await user.type(empty.getByLabelText('Nombres'), 'Nuevo')
    await user.type(empty.getByLabelText('Apellidos'), 'Usuario')
    await user.type(empty.getByLabelText('Correo'), 'nuevo@example.com')
    await user.click(empty.getByRole('button', { name: 'Crear e invitar' }))

    expect(await empty.findByText('Ese usuario ya existe.')).toBeInTheDocument()
    expect(empty.getByLabelText('Usuario')).toHaveAttribute('aria-invalid', 'true')
  })

  it('si no se pudo enviar la invitación lo avisa y ofrece reenviarla', async () => {
    const { user } = await renderUsersTab()

    const dialog = await fillNewUser(user, { username: 'nuevo', email: 'sin-envio@example.com' })
    await user.click(dialog.getByRole('button', { name: 'Crear e invitar' }))

    expect(
      await screen.findByText('Usuario creado, pero no pudimos enviar la invitación'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reenviar' })).toBeInTheDocument()
  })

  it('reenvía la invitación a quien está invitado; con 429 muestra la espera', async () => {
    const { user } = await renderUsersTab()

    await openActions(user, 'Lucía Gómez')
    await user.click(screen.getByRole('menuitem', { name: 'Reenviar invitación' }))
    expect(await screen.findByText('Reenviamos la invitación.')).toBeInTheDocument()

    server.use(
      http.post(apiUrl('/usuarios/:id/reenviar-invitacion/'), () =>
        HttpResponse.json(
          { error: 'Espera.', motivo: 'demasiadas_solicitudes', reintentar_en: 45 },
          { status: 429 },
        ),
      ),
    )
    await openActions(user, 'Lucía Gómez')
    await user.click(screen.getByRole('menuitem', { name: 'Reenviar invitación' }))
    expect(await screen.findByText('Espera 0:45 para volver a enviarla.')).toBeInTheDocument()
  })

  it('al cambiar el correo de un invitado ofrece reenviar la invitación', async () => {
    const { user } = await renderUsersTab()

    await openActions(user, 'Lucía Gómez')
    await user.click(screen.getByRole('menuitem', { name: 'Editar datos' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.clear(dialog.getByLabelText('Correo'))
    await user.type(dialog.getByLabelText('Correo'), 'lucia.nueva@example.com')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('La invitación anterior dejó de servir.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reenviar invitación' })).toBeInTheDocument()
  })

  it('cambia el rol confirmando que se cierran sus sesiones', async () => {
    const { user, table } = await renderUsersTab()

    await openActions(user, 'Carlos Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Cambiar rol' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/se cerrarán sus sesiones/)).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Cambiar rol' })).toBeDisabled()
    await user.selectOptions(dialog.getByLabelText('Rol'), 'Planner')
    await user.click(dialog.getByRole('button', { name: 'Cambiar rol' }))

    expect(await screen.findByText('Carlos Ruiz ahora es Planner.')).toBeInTheDocument()
    const row = table.getByText('Carlos Ruiz').closest('tr') as HTMLElement
    expect(within(row).getByText('Planner')).toBeInTheDocument()
  })

  it('desactiva tras confirmar y luego permite reactivar', async () => {
    const { user, table } = await renderUsersTab()

    await openActions(user, 'Carlos Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Desactivar' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Desactivar' }),
    )

    expect(await screen.findByText('Desactivamos a Carlos Ruiz.')).toBeInTheDocument()
    const row = table.getByText('Carlos Ruiz').closest('tr') as HTMLElement
    expect(within(row).getByText('Desactivado')).toBeInTheDocument()

    await openActions(user, 'Carlos Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Reactivar' }))
    expect(await screen.findByText('Reactivamos a Carlos Ruiz.')).toBeInTheDocument()
  })

  it('cierra las sesiones de un usuario', async () => {
    const { user } = await renderUsersTab()

    await openActions(user, 'Carlos Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Cerrar sus sesiones' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', {
        name: 'Cerrar sesiones',
      }),
    )

    expect(await screen.findByText('Cerramos 2 sesiones de Carlos Ruiz.')).toBeInTheDocument()
  })

  it('un 403 muestra el motivo y no cierra la sesión', async () => {
    server.use(
      http.patch(apiUrl('/usuarios/:id/'), () =>
        HttpResponse.json(
          { error: 'No tienes permiso para esta acción.', motivo: 'sin_permiso' },
          { status: 403 },
        ),
      ),
    )
    const { user } = await renderUsersTab()

    await openActions(user, 'Carlos Ruiz')
    await user.click(screen.getByRole('menuitem', { name: 'Desactivar' }))
    await user.click(
      within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Desactivar' }),
    )

    expect(await screen.findByText('No tienes permiso para esta acción.')).toBeInTheDocument()
    expect(useAuthSessionStore.getState().token).not.toBeNull()
  })
})

describe('Seguridad · Usuarios (administrador)', () => {
  it('crea planners y anfitriones, sin cambiar roles ni ver quién creó a cada uno', async () => {
    const { user, table } = await renderUsersTab('administrador')

    expect(table.queryByRole('columnheader', { name: 'Creado por' })).not.toBeInTheDocument()

    const dialog = await fillNewUser(user, { username: 'nuevo', email: 'nuevo@example.com' })
    const roles = within(dialog.getByLabelText('Rol')).getAllByRole('option')
    expect(roles.map((o) => o.textContent)).toEqual(['Planner', 'Anfitrión'])
    // Un anfitrión sin quinceaños: creará el suyo
    await user.click(dialog.getByRole('button', { name: 'Crear e invitar' }))
    expect(await screen.findByText('Creamos el usuario nuevo.')).toBeInTheDocument()
    const row = (await screen.findByText('Nuevo Usuario')).closest('tr') as HTMLElement
    expect(within(row).getByText('Anfitrión')).toBeInTheDocument()

    await openActions(user, 'Carlos Ruiz')
    expect(screen.queryByRole('menuitem', { name: 'Cambiar rol' })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Desactivar' })).toBeInTheDocument()
  })
})

describe('Seguridad · Usuarios (permisos de cada usuario)', () => {
  it('cada acción sigue su propio permiso; sin los nuevos (backend anterior), no se ofrecen', async () => {
    const [, carlos, lucia, mario] = TEST_MANAGED_USERS
    const { puede_desactivar: _d, puede_cerrar_sesiones: _c, ...oldLucia } = lucia
    server.use(
      http.get(apiUrl('/usuarios/'), () =>
        HttpResponse.json([
          { ...carlos, puede_editar: false, puede_desactivar: false },
          oldLucia,
          { ...mario, puede_editar: false },
        ]),
      ),
    )
    const { user } = await renderUsersTab()
    const actionsOf = async (name: string) => {
      await openActions(user, name)
      const items = screen.getAllByRole('menuitem').map((item) => item.textContent?.trim())
      await user.keyboard('{Escape}')
      return items
    }

    expect(await actionsOf('Carlos Ruiz')).toEqual(['Cerrar sus sesiones'])
    expect(await actionsOf('Lucía Gómez')).toEqual([
      'Editar datos',
      'Cambiar rol',
      'Reenviar invitación',
    ])
    expect(await actionsOf('Mario Vega')).toEqual(['Reactivar'])
  })
})

describe('Seguridad · Usuarios (planner)', () => {
  it('corrige datos y reenvía la invitación, sin desactivar ni cerrar sesiones', async () => {
    const [, carlos, lucia] = TEST_MANAGED_USERS
    server.use(
      http.get(apiUrl('/usuarios/'), () =>
        HttpResponse.json([
          {
            ...carlos,
            rol: 'anfitrion',
            puede_editar: false,
            puede_desactivar: false,
            puede_cerrar_sesiones: false,
          },
          {
            ...lucia,
            rol: 'anfitrion',
            puede_desactivar: false,
            puede_cerrar_sesiones: false,
            evento: { id: 1, nombre_quinceanera: 'Amanda Claribel' },
          },
        ]),
      ),
    )
    const { user, table } = await renderUsersTab('planner')

    expect(table.getByText('Quinceaños de Amanda Claribel')).toBeInTheDocument()
    expect(
      table.queryByRole('button', { name: 'Acciones para Carlos Ruiz' }),
    ).not.toBeInTheDocument()
    await openActions(user, 'Lucía Gómez')
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual([
      'Editar datos',
      'Reenviar invitación',
    ])
  })

  it('sin un quinceaños libre, no puede crear un anfitrión y se le explica', async () => {
    const { user } = await renderUsersTab('planner')
    await user.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByText(/No tienes un quinceaños sin anfitrión/)).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Crear e invitar' })).toBeDisabled()
  })
})

describe('Seguridad · cliente', () => {
  it('solo ve su cuenta, sin pestaña de usuarios', async () => {
    loginAs('cliente')
    renderWithProviders(<SecurityPage />)

    expect(await screen.findByText('Mis datos')).toBeInTheDocument()
    expect(screen.getByText('Cliente')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Usuarios' })).not.toBeInTheDocument()
  })
})
