import { MutationCache, QueryClient } from '@tanstack/react-query'
import { screen, waitFor, within } from '@testing-library/react'
import { toast, Toaster } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'

import { getErrorMessage } from '@/shared/api-client'
import type { Role } from '@/shared/permissions'
import {
  ANONYMIZED_PARTICIPANT,
  assignTableFullHandler,
  seatingHandlers,
  TEST_PARTICIPANTS,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { SeatingPage } from './seating'

/** Página de Mesas con toasts y el toast global de errores (como `src/app/query-client.ts`). */
async function renderSeating(
  rol: Role = 'administrador',
  options?: Parameters<typeof seatingHandlers>[0],
) {
  server.use(...seatingHandlers(options))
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
      <SeatingPage />
      <Toaster />
    </>,
    { queryClient },
  )
  if ((options?.tables?.length ?? 1) > 0) await screen.findByRole('region', { name: 'Mesa 1' })
  return utils
}

const table = (numero: number) => within(screen.getByRole('region', { name: `Mesa ${numero}` }))

afterEach(() => {
  toast.dismiss()
})

describe('Mesas', () => {
  it('lista las mesas con su ocupación y sus invitados', async () => {
    await renderSeating()

    const first = table(1)
    expect(first.getByText('Familia')).toBeInTheDocument()
    expect(first.getByText('de 3 asientos')).toBeInTheDocument()
    expect(first.getByText('1 confirmado')).toBeInTheDocument()
    expect(first.getByRole('progressbar', { name: 'Ocupación de la mesa 1' })).toBeInTheDocument()
    expect(first.getByText('Ana Torres')).toBeInTheDocument()
    // Carla dijo que no asistirá: se marca, pero sigue ocupando su asiento
    expect(first.getByText('Carla Ruiz')).toBeInTheDocument()
    expect(first.getByText('No asistirá')).toBeInTheDocument()

    expect(table(2).getByText('Aún no hay invitados en esta mesa.')).toBeInTheDocument()

    // Bruno (pendiente) puede asistir y no tiene mesa
    const unseated = within(screen.getByRole('region', { name: 'Invitados sin mesa' }))
    expect(unseated.getByText('Bruno Díaz')).toBeInTheDocument()
    expect(unseated.queryByText('Carla Ruiz')).not.toBeInTheDocument()
  })

  it('cuenta invitados, no pases: quien tiene pases extra ocupa un solo asiento', async () => {
    // Ana tiene 1 pase extra y Carla 2: son 2 asientos de 3, no 5
    await renderSeating()

    const first = table(1)
    expect(first.getByText('de 3 asientos').closest('span')).toHaveTextContent('2 de 3 asientos')
    expect(first.queryByText('Completa')).not.toBeInTheDocument()
  })

  it('el cliente solo lee: sin crear, editar, agregar ni quitar', async () => {
    await renderSeating('cliente')

    expect(screen.queryByRole('button', { name: 'Nueva mesa' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Acciones de la mesa/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar invitados/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Quitar a/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Liberar sus asientos' })).not.toBeInTheDocument()
    expect(screen.getByText('1 invitado sentado ya no asistirá.')).toBeInTheDocument()
  })

  it('sin mesas invita a crear la primera', async () => {
    const { user } = await renderSeating('administrador', { tables: [], seats: {} })

    expect(await screen.findByText('Aún no hay mesas')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Nueva mesa' })[1])
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByLabelText('Número de mesa')).toHaveValue(1)
  })

  it('crea una mesa con el siguiente número y la capacidad por defecto', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Nueva mesa' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByLabelText('Número de mesa')).toHaveValue(3)
    expect(dialog.getByLabelText('Capacidad (asientos)')).toHaveValue(10)
    await user.type(dialog.getByLabelText('Nombre (opcional)'), 'Padrinos')
    await user.click(dialog.getByRole('button', { name: 'Crear mesa' }))

    expect(await screen.findByText('Mesa 3 creada.')).toBeInTheDocument()
    expect(await table(3).findByText('Padrinos')).toBeInTheDocument()
  })

  it('valida el formulario y marca el número que el backend rechaza', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Nueva mesa' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.clear(dialog.getByLabelText('Capacidad (asientos)'))
    await user.click(dialog.getByRole('button', { name: 'Crear mesa' }))
    expect(await dialog.findByText('Indica una capacidad entre 1 y 500.')).toBeInTheDocument()

    await user.type(dialog.getByLabelText('Capacidad (asientos)'), '8')
    await user.clear(dialog.getByLabelText('Número de mesa'))
    await user.type(dialog.getByLabelText('Número de mesa'), '2')
    await user.click(dialog.getByRole('button', { name: 'Crear mesa' }))

    expect(await dialog.findByText('Ya existe la mesa 2.')).toBeInTheDocument()
    expect(dialog.getByLabelText('Número de mesa')).toHaveAttribute('aria-invalid', 'true')
  })

  it('edita una mesa y no deja bajar la capacidad de los ya sentados', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Acciones de la mesa 1' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Editar mesa' }))
    const dialog = within(await screen.findByRole('dialog'))
    const capacity = dialog.getByLabelText('Capacidad (asientos)')
    expect(capacity).toHaveValue(3)
    await user.clear(capacity)
    await user.type(capacity, '1')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    expect(await dialog.findByText(/La mesa ya tiene 2 invitado/)).toBeInTheDocument()

    await user.clear(capacity)
    await user.type(capacity, '2')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Mesa 1 actualizada.')).toBeInTheDocument()
    expect(await table(1).findByText('Completa')).toBeInTheDocument()
    expect(table(1).getByRole('button', { name: 'Agregar invitados a la mesa 1' })).toBeDisabled()
  })

  it('al asignar muestra la referencia y busca por ella; en la mesa, solo con los datos retirados', async () => {
    const [ana, bruno] = TEST_PARTICIPANTS
    const anonymized = { ...ANONYMIZED_PARTICIPANT, estado: 'confirmado' as const }
    const { user } = await renderSeating('administrador', {
      participants: [
        ana,
        bruno,
        anonymized,
        { ...anonymized, id: 6, referencia: '6BJW' },
        { ...anonymized, id: 7, referencia: '8DGZ' },
      ],
      seats: { 1: 1, 5: 1 },
    })
    expect(await table(1).findByText('5XCN')).toBeInTheDocument()
    expect(table(1).queryByText('4F2K')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Agregar invitados a la mesa 2' }))
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('7HTX')).toBeInTheDocument()
    await user.type(dialog.getByLabelText('Buscar invitados'), 'KX7M-6BJW')
    expect(dialog.getByText('6BJW')).toBeInTheDocument()
    expect(dialog.queryByText('8DGZ')).not.toBeInTheDocument()
    expect(dialog.queryByText('7HTX')).not.toBeInTheDocument()
  })

  it('sienta a un invitado sin mesa y deja de listarlo como pendiente de mesa', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Agregar invitados a la mesa 2' }))
    const dialog = within(await screen.findByRole('dialog'))
    // Solo quienes pueden asistir y no tienen mesa: Bruno (Carla no asistirá, Ana ya tiene mesa)
    expect(dialog.getAllByRole('checkbox')).toHaveLength(2)
    expect(dialog.queryByText('Ana Torres')).not.toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Sentar en la mesa' })).toBeDisabled()

    await user.click(dialog.getByRole('checkbox', { name: /Bruno Díaz/ }))
    expect(dialog.getByText('1 seleccionado')).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Sentar en la mesa' }))

    expect(await screen.findByText('1 invitado sentado en la mesa 2.')).toBeInTheDocument()
    expect(await table(2).findByText('Bruno Díaz')).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Invitados sin mesa' })).not.toBeInTheDocument(),
    )
  })

  it('mueve a quien ya tenía mesa: un invitado está en una sola', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Agregar invitados a la mesa 2' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(
      dialog.getByRole('checkbox', { name: /Mostrar también a quienes ya tienen mesa/ }),
    )
    await user.click(dialog.getByRole('checkbox', { name: /Ana Torres/ }))
    await user.click(dialog.getByRole('button', { name: 'Sentar en la mesa' }))

    expect(await screen.findByText('1 venía de otra mesa.')).toBeInTheDocument()
    expect(await table(2).findByText('Ana Torres')).toBeInTheDocument()
    await waitFor(() => expect(table(1).queryByText('Ana Torres')).not.toBeInTheDocument())
  })

  it('no deja elegir más invitados que asientos libres', async () => {
    const extra = {
      ...TEST_PARTICIPANTS[1],
      id: 4,
      token: 'tok-dora',
      nombre_completo: 'Dora Paz',
      nombre_visible: 'Dora Paz',
    }
    const { user } = await renderSeating('administrador', {
      participants: [...TEST_PARTICIPANTS, extra],
    })

    // A la mesa 1 le queda un asiento; hay dos invitados sin mesa
    await user.click(screen.getByRole('button', { name: 'Agregar invitados a la mesa 1' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('checkbox', { name: /Bruno Díaz/ }))

    expect(dialog.getByText('La mesa quedará completa')).toBeInTheDocument()
    expect(dialog.getByRole('checkbox', { name: /Dora Paz/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    // Se puede desmarcar para elegir a otro
    await user.click(dialog.getByRole('checkbox', { name: /Bruno Díaz/ }))
    expect(dialog.getByRole('checkbox', { name: /Dora Paz/ })).not.toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('si la mesa se llenó desde otra sesión, muestra el motivo del backend', async () => {
    const { user } = await renderSeating()
    server.use(assignTableFullHandler)

    await user.click(screen.getByRole('button', { name: 'Agregar invitados a la mesa 1' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('checkbox', { name: /Bruno Díaz/ }))
    await user.click(dialog.getByRole('button', { name: 'Sentar en la mesa' }))

    expect(await screen.findByText('La mesa 1 no tiene asientos libres.')).toBeInTheDocument()
    // No se sentó a nadie y el diálogo sigue abierto para elegir de nuevo
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    // Con el diálogo modal abierto, el resto de la página queda oculto a los lectores de pantalla
    const first = within(screen.getByRole('region', { name: 'Mesa 1', hidden: true }))
    expect(first.getByText('Ana Torres')).toBeInTheDocument()
    expect(first.queryByText('Bruno Díaz')).not.toBeInTheDocument()
  })

  it('quita a un invitado de su mesa', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Quitar a Ana Torres de la mesa 1' }))

    expect(await screen.findByText('Ana Torres ya no está en la mesa 1.')).toBeInTheDocument()
    await waitFor(() => expect(table(1).queryByText('Ana Torres')).not.toBeInTheDocument())
    const unseated = within(await screen.findByRole('region', { name: 'Invitados sin mesa' }))
    expect(await unseated.findByText('Ana Torres')).toBeInTheDocument()
  })

  it('libera los asientos de quienes ya no asistirán', async () => {
    const { user } = await renderSeating()

    expect(screen.getByText('1 invitado sentado ya no asistirá.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Liberar sus asientos' }))

    expect(await screen.findByText('1 asiento liberado.')).toBeInTheDocument()
    await waitFor(() => expect(table(1).queryByText('Carla Ruiz')).not.toBeInTheDocument())
    expect(screen.queryByText('1 invitado sentado ya no asistirá.')).not.toBeInTheDocument()
  })

  it('elimina una mesa: sus invitados quedan sin mesa', async () => {
    const { user } = await renderSeating()

    await user.click(screen.getByRole('button', { name: 'Acciones de la mesa 1' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Eliminar mesa' }))
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/2 invitados quedarán sin mesa/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Eliminar mesa' }))

    expect(
      await screen.findByText('Mesa 1 eliminada. 2 invitados quedaron sin mesa.'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Mesa 1' })).not.toBeInTheDocument(),
    )
    const unseated = within(screen.getByRole('region', { name: 'Invitados sin mesa' }))
    expect(await unseated.findByText('Ana Torres')).toBeInTheDocument()
  })
})
