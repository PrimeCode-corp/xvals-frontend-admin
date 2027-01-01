import { MutationCache, QueryClient } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import { toast, Toaster } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'

import { getErrorMessage } from '@/shared/api-client'
import type { Role } from '@/shared/permissions'
import { attendanceHandlers, entryNotConfirmedHandler, TEST_ATTENDANCE } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { AttendancePage } from './attendance'

/** Página de Asistencia con toasts y el toast global de errores (como `src/app/query-client.ts`). */
async function renderAttendance(rol: Role = 'administrador', rows = TEST_ATTENDANCE) {
  server.use(...attendanceHandlers(rows))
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
      <AttendancePage />
      <Toaster />
    </>,
    { queryClient },
  )
  if (rows.length > 0) await screen.findByRole('listitem', { name: rows[0].nombre_completo })
  return utils
}

const row = (name: string) => within(screen.getByRole('listitem', { name }))
const guestNames = () =>
  within(screen.getByRole('list', { name: 'Invitados' }))
    .getAllByRole('listitem')
    .map((item) => item.getAttribute('aria-label'))
const meter = (label: string) => screen.getByRole('progressbar', { name: new RegExp(label) })

afterEach(() => {
  toast.dismiss()
})

describe('Asistencia', () => {
  it('lista a los invitados con su mesa, sus pases extra y quién ya ingresó', async () => {
    await renderAttendance()

    const ana = row('Ana Torres')
    expect(ana.getByText('Mesa 7 · Familia')).toBeInTheDocument()
    expect(ana.getByText('2 pases extra')).toBeInTheDocument()
    expect(ana.getByRole('button', { name: 'Registrar ingreso de Ana Torres' })).toBeEnabled()

    const bruno = row('Bruno Díaz')
    expect(bruno.getByText('Sin mesa')).toBeInTheDocument()
    expect(bruno.getByText('Sin pases extra')).toBeInTheDocument()

    const carla = row('Carla Ruiz')
    expect(carla.getByText(/^Ingresó \d/)).toBeInTheDocument()
    expect(carla.getByText('de 3 extras').closest('span')).toHaveTextContent('1 de 3 extras')
    expect(carla.queryByRole('button', { name: /Registrar ingreso/ })).not.toBeInTheDocument()
  })

  it('resume cuántos invitados y cuántas personas (con pases extra) ingresaron', async () => {
    await renderAttendance()

    // Confirmados: Ana (1 + 2), Bruno (1) y Carla (1 + 3) = 3 invitados, 8 personas
    expect(meter('Invitados que ingresaron')).toHaveAccessibleName(
      'Invitados que ingresaron: 1 de 3',
    )
    expect(meter('Personas en el evento')).toHaveAccessibleName('Personas en el evento: 2 de 8')
    expect(screen.getByText('2 confirmados por llegar')).toBeInTheDocument()
  })

  it('quien no confirmó o tiene la invitación cancelada no puede ingresar', async () => {
    await renderAttendance()

    const dora = row('Dora Paz')
    expect(dora.getByText('Pendiente')).toBeInTheDocument()
    expect(dora.getByText(/No confirmó\. Inscríbelo en Participantes/)).toBeInTheDocument()
    expect(dora.queryByRole('button')).not.toBeInTheDocument()

    const elias = row('Elías Luna')
    expect(elias.getByText(/Invitación cancelada/)).toBeInTheDocument()
    expect(elias.queryByRole('button')).not.toBeInTheDocument()
  })

  it('distingue por la referencia a dos invitados con el mismo nombre', async () => {
    const [ana, bruno] = TEST_ATTENDANCE
    const { user } = await renderAttendance('administrador', [
      ana,
      { ...bruno, nombre_completo: 'Eva Sol' },
      { ...bruno, id: 9, nombre_completo: 'Eva Sol', referencia: '8DGZ' },
    ])
    expect(screen.getByText('7HTX')).toBeInTheDocument()
    expect(screen.getByText('8DGZ')).toBeInTheDocument()

    const search = screen.getByLabelText('Buscar invitado')
    expect(search).toHaveAttribute('placeholder', 'Buscar por nombre, celular o referencia')
    await user.type(search, 'kx7m-8dgz')
    expect(guestNames()).toEqual(['Eva Sol'])
    expect(screen.getByText('8DGZ')).toBeInTheDocument()
  })

  it('con los datos retirados dice el motivo, sin mandar a inscribirlo', async () => {
    const [ana, , , dora, elias] = TEST_ATTENDANCE
    await renderAttendance('administrador', [
      { ...ana, anonimizado: true },
      { ...dora, anonimizado: true },
      { ...dora, id: 6, nombre_completo: 'Fito Sol', estado: 'rechazado', anonimizado: true },
      { ...elias, anonimizado: true },
    ])

    for (const [name, reason] of [
      ['Dora Paz', 'No confirmó.'],
      ['Fito Sol', 'Respondió que no asistirá.'],
      ['Elías Luna', 'Invitación cancelada.'],
    ]) {
      expect(row(name).getByText(reason)).toBeInTheDocument()
      expect(row(name).getByText('Datos retirados')).toBeInTheDocument()
    }
    // El confirmado que aún puede ingresar queda igual
    expect(row('Ana Torres').getByRole('button', { name: /^Registrar ingreso/ })).toBeEnabled()
    expect(row('Ana Torres').queryByText('Datos retirados')).not.toBeInTheDocument()
  })

  it('el cliente solo lee: sin registrar, corregir ni deshacer', async () => {
    await renderAttendance('cliente')

    expect(screen.queryByRole('button', { name: /Registrar ingreso/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /acompañante/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Deshacer/ })).not.toBeInTheDocument()
    expect(row('Ana Torres').getByText('Aún no llega')).toBeInTheDocument()
    expect(row('Carla Ruiz').getByText('de 3 extras')).toBeInTheDocument()
  })

  it('registra con un toque a quien no tiene pases extra', async () => {
    const { user } = await renderAttendance()

    await user.click(screen.getByRole('button', { name: 'Registrar ingreso de Bruno Díaz' }))

    expect(await screen.findByText('Bruno Díaz ingresó solo.')).toBeInTheDocument()
    expect(await row('Bruno Díaz').findByText(/^Ingresó \d/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(meter('Invitados que ingresaron')).toHaveAccessibleName(
      'Invitados que ingresaron: 2 de 3',
    )
  })

  it('a quien tiene pases extra le pregunta con cuántos acompañantes ingresa', async () => {
    const { user } = await renderAttendance()

    await user.click(screen.getByRole('button', { name: 'Registrar ingreso de Ana Torres' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('Ana Torres · Mesa 7 · Familia')).toBeInTheDocument()
    expect(dialog.getByText(/Tiene 2 pases extra/)).toBeInTheDocument()
    // Empieza en 0 y no deja pasar de sus pases extra
    expect(dialog.getByRole('status', { name: 'Acompañantes' })).toHaveTextContent('0')
    expect(dialog.getByRole('button', { name: 'Un acompañante menos' })).toBeDisabled()
    await user.click(dialog.getByRole('button', { name: 'Un acompañante más' }))
    await user.click(dialog.getByRole('button', { name: 'Un acompañante más' }))
    expect(dialog.getByRole('button', { name: 'Un acompañante más' })).toBeDisabled()
    await user.click(dialog.getByRole('button', { name: 'Un acompañante menos' }))
    expect(
      dialog.getByText('Ingresan 2 personas: el invitado y 1 acompañante.'),
    ).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Registrar ingreso' }))

    expect(await screen.findByText('Ana Torres ingresó con 1 acompañante.')).toBeInTheDocument()
    // El toast recuerda la mesa
    expect(screen.getAllByText('Mesa 7 · Familia').length).toBeGreaterThan(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(row('Ana Torres').getByText('de 2 extras').closest('span')).toHaveTextContent(
      '1 de 2 extras',
    )
    expect(meter('Personas en el evento')).toHaveAccessibleName('Personas en el evento: 4 de 8')
  })

  it('"Todos" marca todos sus pases extra de una vez', async () => {
    const { user } = await renderAttendance()

    await user.click(screen.getByRole('button', { name: 'Registrar ingreso de Ana Torres' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Todos (2)' }))
    await user.click(dialog.getByRole('button', { name: 'Registrar ingreso' }))

    expect(await screen.findByText('Ana Torres ingresó con 2 acompañantes.')).toBeInTheDocument()
  })

  it('suma y resta acompañantes de quien ya ingresó, sin pasar de sus pases extra', async () => {
    const { user } = await renderAttendance()
    const extras = () => row('Carla Ruiz').getByText('de 3 extras').closest('span')

    await user.click(screen.getByRole('button', { name: 'Un acompañante más de Carla Ruiz' }))
    await waitFor(() => expect(extras()).toHaveTextContent('2 de 3 extras'))
    await user.click(screen.getByRole('button', { name: 'Un acompañante más de Carla Ruiz' }))
    await waitFor(() => expect(extras()).toHaveTextContent('3 de 3 extras'))
    expect(screen.getByRole('button', { name: 'Un acompañante más de Carla Ruiz' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Un acompañante menos de Carla Ruiz' }))
    await waitFor(() => expect(extras()).toHaveTextContent('2 de 3 extras'))
    expect(meter('Personas en el evento')).toHaveAccessibleName('Personas en el evento: 3 de 8')
  })

  it('deshace un ingreso registrado por error, con confirmación', async () => {
    const { user } = await renderAttendance()

    await user.click(screen.getByRole('button', { name: 'Deshacer el ingreso de Carla Ruiz' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/y el de su acompañante/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Deshacer ingreso' }))

    expect(await screen.findByText('Se deshizo el ingreso de Carla Ruiz.')).toBeInTheDocument()
    expect(
      await screen.findByRole('button', { name: 'Registrar ingreso de Carla Ruiz' }),
    ).toBeInTheDocument()
    expect(meter('Personas en el evento')).toHaveAccessibleName('Personas en el evento: 0 de 8')
  })

  it('busca por nombre sin tildes y filtra por ingreso', async () => {
    const { user } = await renderAttendance()

    await user.type(screen.getByRole('searchbox', { name: 'Buscar invitado' }), 'diaz')
    expect(guestNames()).toEqual(['Bruno Díaz'])

    await user.clear(screen.getByRole('searchbox', { name: 'Buscar invitado' }))
    await user.click(screen.getByRole('button', { name: /Por llegar/ }))
    expect(guestNames()).toEqual(['Ana Torres', 'Bruno Díaz'])
    await user.click(screen.getByRole('button', { name: /Ingresaron/ }))
    expect(guestNames()).toEqual(['Carla Ruiz'])

    await user.type(screen.getByRole('searchbox', { name: 'Buscar invitado' }), 'zzz')
    expect(screen.getByText('Ningún invitado coincide')).toBeInTheDocument()
  })

  it('tras registrar un ingreso limpia la búsqueda para el siguiente invitado', async () => {
    const { user } = await renderAttendance()
    const search = screen.getByRole('searchbox', { name: 'Buscar invitado' })

    await user.type(search, 'bruno')
    await user.click(screen.getByRole('button', { name: 'Registrar ingreso de Bruno Díaz' }))

    expect(await screen.findByText('Bruno Díaz ingresó solo.')).toBeInTheDocument()
    expect(search).toHaveValue('')
    expect(guestNames()).toHaveLength(5)
  })

  it('si el backend lo rechaza, muestra el motivo y no lo marca', async () => {
    const { user } = await renderAttendance()
    server.use(entryNotConfirmedHandler)

    await user.click(screen.getByRole('button', { name: 'Registrar ingreso de Bruno Díaz' }))

    expect(await screen.findByText(/Este invitado respondió que no asistirá/)).toBeInTheDocument()
    expect(row('Bruno Díaz').queryByText(/^Ingresó/)).not.toBeInTheDocument()
  })

  it('pinta la lista por partes y muestra el resto con "Mostrar más"', async () => {
    const many = Array.from({ length: 65 }, (_, i) => ({
      ...TEST_ATTENDANCE[1],
      id: i + 1,
      nombre_completo: `Invitado ${String(i + 1).padStart(2, '0')}`,
    }))
    const { user } = await renderAttendance('administrador', many)

    expect(guestNames()).toHaveLength(60)
    await user.click(screen.getByRole('button', { name: 'Mostrar más (5)' }))
    expect(guestNames()).toHaveLength(65)
  })

  it('sin invitados lo dice', async () => {
    await renderAttendance('administrador', [])

    expect(await screen.findByText('Aún no hay invitados registrados.')).toBeInTheDocument()
  })
})
