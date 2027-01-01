import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { toast, Toaster } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import {
  deletedParticipantsHandlers,
  TEST_DELETED,
  TEST_DELETED_ANONYMIZED,
  type TestDeletedParticipant,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { DeletedParticipantsPage } from './deleted-participants'

type Options = Parameters<typeof deletedParticipantsHandlers>[1]
type Changes = Partial<TestDeletedParticipant>

const guest = (id: number, name: string, changes: Changes = {}): TestDeletedParticipant => ({
  ...TEST_DELETED,
  id,
  nombre_completo: name,
  mesa_anterior: null,
  aviso_cancelacion: null,
  ...changes,
})

function renderPage(deleted: TestDeletedParticipant[] = [TEST_DELETED], options?: Options) {
  loginAs('administrador')
  server.use(...deletedParticipantsHandlers(deleted, options))
  return renderWithProviders(
    <>
      <DeletedParticipantsPage deliveriesHref="/quinceanos/1/envios" />
      <Toaster />
    </>,
  )
}
type User = ReturnType<typeof renderPage>['user']

const row = async (name: string) => within(await screen.findByRole('listitem', { name }))
const dialog = async () => within(await screen.findByRole('dialog'))

/** Selecciona a todos y confirma. */
async function restoreAll(user: User, count: number) {
  await user.click(
    await screen.findByRole('checkbox', { name: 'Seleccionar todos los eliminados' }),
  )
  await user.click(screen.getByRole('button', { name: /^Restaurar \d+ seleccionados?$/ }))
  await user.click(
    (await dialog()).getByRole('button', {
      name: count === 1 ? 'Restaurar' : `Restaurar ${count}`,
    }),
  )
}

const failWith = (method: 'get' | 'post', status: number, body: object) =>
  server.use(
    http[method](
      `${env.VITE_API_URL}/invitados/${method === 'get' ? 'eliminados' : 'restaurar'}/`,
      () => HttpResponse.json(body, { status }),
    ),
  )

describe('DeletedParticipantsPage', () => {
  // Sonner guarda los avisos fuera de React
  afterEach(() => {
    toast.dismiss()
  })

  it('muestra quién es, su estado, la mesa que tenía y quién lo eliminó', async () => {
    renderPage()
    const item = await row('Diego Paz')
    expect(
      item.getByText('+51911111111 · diego@example.com · DNI 44556677 · 2 pases extra'),
    ).toBeInTheDocument()
    expect(item.getByText('Confirmado')).toBeInTheDocument()
    expect(item.getByText('Tenía la mesa 4')).toBeInTheDocument()
    expect(item.getByText(/^Eliminado el .* por Paula Luna$/)).toBeInTheDocument()
  })

  it('a quien se le retiraron los datos lo marca, y se puede restaurar', async () => {
    const { user } = renderPage([TEST_DELETED, TEST_DELETED_ANONYMIZED])
    const item = await row('Invitado anonimizado')
    expect(item.getByText('Datos retirados')).toBeInTheDocument()
    expect((await row('Diego Paz')).queryByText('Datos retirados')).not.toBeInTheDocument()

    await user.click(item.getByRole('button', { name: 'Restaurar a Invitado anonimizado' }))
    // Su enlace no vuelve a funcionar
    expect(
      (await dialog()).getByText(/y los de quienes tienen los datos retirados\.$/),
    ).toBeInTheDocument()
    await user.click((await dialog()).getByRole('button', { name: 'Restaurar' }))
    expect(await screen.findByText('Volvió 1 invitado')).toBeInTheDocument()
  })

  it.each<[TestDeletedParticipant['eliminado_por_tipo'], Changes['eliminado_por'], RegExp]>([
    ['usuario', { id: '3', name: 'Ana Pérez' }, /por Ana Pérez$/],
    ['aplicacion', null, /por una aplicación conectada$/],
    ['desconocido', null, /No consta quién lo eliminó$/],
    // La cuenta ya no existe: tampoco se inventa
    ['usuario', null, /No consta quién lo eliminó$/],
  ])('quién lo eliminó: %s', async (eliminado_por_tipo, eliminado_por, text) => {
    renderPage([{ ...TEST_DELETED, eliminado_por_tipo, eliminado_por: eliminado_por ?? null }])
    expect((await row('Diego Paz')).getByText(text)).toBeInTheDocument()
  })

  // En la lista, y si antes y después de restaurar se dice que cree que ya no está invitado
  it.each<[TestDeletedParticipant['aviso_cancelacion'], string | null, string | null]>([
    ['enviado', 'Se le avisó de la cancelación', 'Diego Paz'],
    ['dudoso', 'Quizá se le avisó de la cancelación', 'Diego Paz (no se sabe si le llegó)'],
    ['pendiente', 'Aviso de cancelación sin enviar', null],
    [null, null, null],
  ])('aviso de cancelación: %s', async (aviso_cancelacion, badge, warned) => {
    const { user } = renderPage([{ ...TEST_DELETED, aviso_cancelacion }])
    const item = await row('Diego Paz')
    if (badge) expect(item.getByText(badge)).toBeInTheDocument()
    else expect(item.queryByText(/cancelación/)).not.toBeInTheDocument()

    const expectWarning = (scope: Awaited<ReturnType<typeof dialog>>) => {
      const title = scope.queryByText('A 1 invitado se le avisó de la cancelación')
      if (!warned) return expect(title).not.toBeInTheDocument()
      expect(title).toBeInTheDocument()
      expect(scope.getByText(warned)).toBeInTheDocument()
    }
    await user.click(item.getByRole('button', { name: 'Restaurar a Diego Paz' }))
    expectWarning(await dialog())
    await user.click((await dialog()).getByRole('button', { name: 'Restaurar' }))
    await screen.findByText('Volvió 1 invitado')
    expectWarning(await dialog())
  })

  it('distingue el enlace anulado del cancelado y a quien no tiene nombre', async () => {
    renderPage([
      guest(1, 'Ana Uno', { activa: false }),
      guest(2, 'Beto Dos', { activa: false, estado: 'cancelado' }),
      guest(3, '', { documento: undefined }),
    ])
    expect((await row('Ana Uno')).getByText('Enlace anulado')).toBeInTheDocument()
    const cancelled = await row('Beto Dos')
    expect(cancelled.getByText('Cancelado')).toBeInTheDocument()
    expect(cancelled.queryByText('Enlace anulado')).not.toBeInTheDocument()
    expect(await row('Sin nombre · +51911111111')).toBeDefined()
  })

  it('antes de restaurar explica qué pasa; después, el resultado, y sale de la lista', async () => {
    const { user } = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Restaurar a Diego Paz' }))
    const confirm = await dialog()
    expect(confirm.getByText('No se envía ningún correo.')).toBeInTheDocument()
    expect(confirm.getByText(/Vuelve sin mesa/)).toBeInTheDocument()
    await user.click(confirm.getByRole('button', { name: 'Restaurar' }))

    expect(await screen.findByText('Volvió 1 invitado')).toBeInTheDocument()
    expect((await dialog()).getByText('Diego Paz: tenía la mesa 4')).toBeInTheDocument()
    expect(screen.queryByText('Están en un envío sin terminar')).not.toBeInTheDocument()
    await user.click((await dialog()).getByRole('button', { name: 'Cerrar' }))
    expect(await screen.findByText('No hay invitados eliminados')).toBeInTheDocument()
  })

  it('dice a quién le llegaría un correo de un envío sin terminar, y cuál', async () => {
    const { user } = renderPage(
      [guest(1, 'Ana Uno'), guest(2, 'Beto Dos'), guest(3, 'Caro Tres'), guest(4, 'Dani Cuatro')],
      { pendingSends: { 1: ['invitacion'], 2: ['pedir_datos', 'avisar_datos'], 3: ['nuevo'] } },
    )
    await restoreAll(user, 4)
    expect(await screen.findByText('Están en un envío sin terminar')).toBeInTheDocument()
    const outcome = await dialog()
    expect(outcome.getByText('Ana Uno: la invitación')).toBeInTheDocument()
    expect(
      outcome.getByText('Beto Dos: el pedido de datos faltantes y el aviso de datos actualizados'),
    ).toBeInTheDocument()
    expect(outcome.getByText('Caro Tres: otro correo')).toBeInTheDocument()
    expect(outcome.queryByText(/Dani Cuatro/)).not.toBeInTheDocument()
    expect(outcome.getByRole('button', { name: 'Ver envíos sin terminar' })).toHaveAttribute(
      'href',
      '/quinceanos/1/envios',
    )
  })

  it('confirma solo los duplicados marcados, sin reenviar a los que ya entraron', async () => {
    const sent: object[] = []
    const match = { id: 1, nombre: 'Ana Torres' }
    const { user } = renderPage(
      [guest(1, 'Ana Uno'), guest(2, 'Beto Dos'), guest(3, 'Caro Tres')],
      {
        duplicates: {
          2: [{ ...match, coincide: 'datos' }],
          3: [{ ...match, nombre: '', coincide: 'documento' }],
        },
        onRestore: (body) => sent.push(body),
      },
    )
    await restoreAll(user, 3)

    expect(await screen.findByText('Volvió 1 invitado')).toBeInTheDocument()
    const outcome = await dialog()
    expect(
      outcome.getByText('Coincide con Ana Torres (mismo nombre, correo y celular)'),
    ).toBeInTheDocument()
    expect(
      outcome.getByText('Coincide con un invitado sin nombre (mismo documento)'),
    ).toBeInTheDocument()
    expect(outcome.getByRole('button', { name: 'Restaurar de todos modos' })).toBeDisabled()
    await user.click(outcome.getByRole('checkbox', { name: 'Restaurar a Beto Dos de todos modos' }))
    await user.click(outcome.getByRole('button', { name: 'Restaurar de todos modos (1)' }))

    expect(await screen.findByText('Volvieron 2 invitados')).toBeInTheDocument()
    expect(sent).toEqual([{ ids: [1, 2, 3] }, { ids: [2], confirmar_duplicado: true }])
    // La que no se marcó sigue sin restaurar y se puede confirmar después
    expect(
      outcome.queryByRole('checkbox', { name: 'Restaurar a Beto Dos de todos modos' }),
    ).not.toBeInTheDocument()
    expect(
      outcome.getByRole('checkbox', { name: 'Restaurar a Caro Tres de todos modos' }),
    ).toBeInTheDocument()
  })

  it.each([
    ['no_eliminado', 'Ya está en la lista de invitados.'],
    ['no_encontrado', 'No existe en este quinceaños.'],
    ['motivo_nuevo', 'Un motivo que el panel no conoce.'],
  ])('si no se restaura (%s), dice quién y por qué', async (motivo, error) => {
    const { user } = renderPage([TEST_DELETED], { rejected: { 51: { motivo, error } } })
    await restoreAll(user, 1)
    expect(await screen.findByText('No se restauró a nadie')).toBeInTheDocument()
    expect(screen.getByText(`Diego Paz: ${error}`)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /de todos modos/ })).not.toBeInTheDocument()
  })

  it('busca, y restaura solo a los encontrados', async () => {
    const sent: object[] = []
    const { user } = renderPage(
      [guest(1, 'Ana Uno'), guest(2, 'Beto Dos', { correo: 'beto@example.com' })],
      { onRestore: (body) => sent.push(body) },
    )
    await user.type(await screen.findByLabelText('Buscar eliminados'), 'BETO@')
    expect(screen.queryByRole('listitem', { name: 'Ana Uno' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Seleccionar los encontrados' }))
    await user.click(screen.getByRole('button', { name: 'Restaurar 1 seleccionado' }))
    await user.click((await dialog()).getByRole('button', { name: 'Restaurar' }))
    await screen.findByText('Volvió 1 invitado')
    expect(sent).toEqual([{ ids: [2] }])
  })

  it('muestra la referencia, la copia y busca por ella', async () => {
    const { user } = renderPage([
      TEST_DELETED,
      TEST_DELETED_ANONYMIZED,
      guest(3, 'Sin Referencia', { referencia: '' }),
    ])
    const item = await row('Invitado anonimizado')
    expect(item.getByText('KX7M-2QHS')).toBeInTheDocument()
    expect((await row('Sin Referencia')).queryByText(/Ref\./)).not.toBeInTheDocument()

    await user.click(item.getByRole('button', { name: 'Copiar la referencia KX7M-2QHS' }))
    expect(await navigator.clipboard.readText()).toBe('KX7M-2QHS')

    const search = screen.getByLabelText('Buscar eliminados')
    expect(search).toHaveAttribute('title', 'Buscar por nombre, referencia, celular o correo')
    await user.type(search, 'kx7m 2qhs')
    expect(await row('Invitado anonimizado')).toBeDefined()
    expect(screen.queryByRole('listitem', { name: 'Diego Paz' })).not.toBeInTheDocument()
  })

  it('sin resultados en la búsqueda, y si hay más de los que llegan, lo dice', async () => {
    const { user } = renderPage([TEST_DELETED], { total: 2500 })
    expect(
      await screen.findByText('Mostramos los 1 eliminados más recientes de 2500.'),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText('Buscar eliminados'), 'zzz')
    expect(screen.getByText('Sin resultados')).toBeInTheDocument()
  })

  it('vacío', async () => {
    renderPage([])
    expect(await screen.findByText('No hay invitados eliminados')).toBeInTheDocument()
  })

  it('si no carga, permite reintentar', async () => {
    const { user } = renderPage()
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/eliminados/`, () => HttpResponse.error(), {
        once: true,
      }),
    )
    expect(screen.getByText('Cargando eliminados…')).toBeInTheDocument()
    expect(await screen.findByText('No pudimos cargar los eliminados.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await row('Diego Paz')).toBeDefined()
  })

  it('si se corta al restaurar, avisa de que pudo hacerse y deja repetir', async () => {
    const { user } = renderPage()
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/restaurar/`, () => HttpResponse.error(), {
        once: true,
      }),
    )
    await restoreAll(user, 1)
    expect(await screen.findByText(/Puede que alguno sí haya vuelto/)).toBeInTheDocument()
    await user.click((await dialog()).getByRole('button', { name: 'Restaurar' }))
    expect(await screen.findByText('Volvió 1 invitado')).toBeInTheDocument()
  })

  it('un 400 se muestra en el diálogo', async () => {
    const { user } = renderPage()
    failWith('post', 400, { error: 'Revisa los datos.', errores: { ids: ['Lista inválida.'] } })
    await restoreAll(user, 1)
    expect(await screen.findByText('Revisa los datos.')).toBeInTheDocument()
    expect(screen.queryByText(/Puede que alguno/)).not.toBeInTheDocument()
  })

  it.each([
    [403, 'No tienes permiso para restaurar.'],
    [404, 'El quinceaños no existe.'],
  ])('un %i al restaurar cierra el diálogo y lo dice', async (status, error) => {
    const { user } = renderPage()
    failWith('post', status, { error })
    await restoreAll(user, 1)
    expect(await screen.findByText(error)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
