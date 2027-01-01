import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { Toaster } from 'sonner'
import { describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import type { Role } from '@/shared/permissions'
import {
  accountHandlerWith,
  eventHandlersWith,
  TEST_EVENT,
  TEST_EVENT_2,
  TEST_EVENT_PEOPLE,
  type TestEvent,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { EventsPage } from './events'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`

function renderEvents(events: TestEvent[], rol: Role = 'administrador') {
  server.use(...eventHandlersWith(events))
  loginAs(rol)
  return renderWithProviders(
    <>
      <EventsPage />
      <Toaster />
    </>,
    { initialEntries: ['/quinceanos'] },
  )
}

type User = ReturnType<typeof renderEvents>['user']

const card = (name: string) => screen.findByRole('article', { name })

async function chooseAction(user: User, name: string, action: string) {
  await user.click(await screen.findByRole('button', { name: `Acciones para ${name}` }))
  await user.click(await screen.findByRole('menuitem', { name: action }))
}

const failWith = (
  method: 'post' | 'patch' | 'delete',
  path: string,
  status: number,
  body: object,
) => server.use(http[method](apiUrl(path), () => HttpResponse.json(body, { status })))

describe('EventsPage', () => {
  it('lista los eventos con su fecha, estado, invitados y enlace', async () => {
    renderEvents([
      { ...TEST_EVENT_2, estado: 'finalizado', planner: { id: '12', name: 'Paula Luna' } },
      TEST_EVENT,
    ])

    const amanda = within(await card('Amanda Claribel'))
    expect(amanda.getByText('21 de diciembre, 2026 · 20:00')).toBeInTheDocument()
    expect(amanda.getByText('Activo')).toBeInTheDocument()
    expect(amanda.getByText('3 invitados')).toBeInTheDocument()
    expect(amanda.queryByText(/Planner/)).not.toBeInTheDocument()
    expect(amanda.getByRole('button', { name: 'Abrir Amanda Claribel' })).toHaveAttribute(
      'href',
      '/quinceanos/1',
    )

    const valentina = within(await card('Valentina Ríos'))
    expect(valentina.getByText('Archivado')).toBeInTheDocument()
    expect(valentina.getByText('Planner: Paula Luna')).toBeInTheDocument()
  })

  it('sin eventos, invita a crear el primero', async () => {
    const { user } = renderEvents([])

    expect(await screen.findByText('Aún no tienes un quinceaños')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Nuevo quinceaños' }))
    expect(await screen.findByRole('dialog', { name: 'Nuevo quinceaños' })).toBeInTheDocument()
  })

  const menuOf = async (user: User, name: string) => {
    await user.click(await screen.findByRole('button', { name: `Acciones para ${name}` }))
    const items = (await screen.findAllByRole('menuitem')).map((item) => item.textContent?.trim())
    await user.keyboard('{Escape}')
    return items
  }

  it('planner: gestiona sus eventos y ve su cupo', async () => {
    const { user } = renderEvents([TEST_EVENT], 'planner')

    expect(await screen.findByText(/Tienes 1 de 5 quinceaños\./)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Nuevo quinceaños' })).toBeInTheDocument()
    expect(await menuOf(user, 'Amanda Claribel')).toEqual([
      'Editar',
      'Archivar',
      'Crear anfitrión',
      'Eliminar',
    ])
  })

  it('planner con el cupo lleno: no crea y se le dice qué hacer', async () => {
    renderEvents([TEST_EVENT], 'planner')
    server.use(
      accountHandlerWith({
        rol: 'planner',
        eventos: { puede_crear: false, motivo: 'limite_eventos', total: 5, limite: 5 },
      }),
    )

    expect(
      await screen.findByText(/Tienes 5 de 5 quinceaños\. Elimina uno para crear otro\./),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuevo quinceaños' })).not.toBeInTheDocument()
  })

  it('anfitrión sin evento: puede crear el suyo', async () => {
    const { user } = renderEvents([], 'anfitrion')
    server.use(accountHandlerWith({ rol: 'anfitrion', eventos: { puede_crear: true } }))

    expect(await screen.findByText('Aún no tienes un quinceaños')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: 'Nuevo quinceaños' }))
    expect(await screen.findByRole('dialog', { name: 'Nuevo quinceaños' })).toBeInTheDocument()
  })

  it('anfitrión sin planner: gestiona su evento, pero no crea otro', async () => {
    const { user } = renderEvents([TEST_EVENT], 'anfitrion')

    expect(await menuOf(user, 'Amanda Claribel')).toEqual(['Editar', 'Archivar', 'Eliminar'])
    expect(screen.queryByRole('button', { name: 'Nuevo quinceaños' })).not.toBeInTheDocument()
  })

  it.each([
    ['cliente', null],
    ['anfitrion', { id: '20', name: 'Paula Luna' }],
  ] as const)('%s (planner: %j): solo ve y abre', async (rol, planner) => {
    renderEvents([{ ...TEST_EVENT, planner }], rol)

    expect(await card('Amanda Claribel')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuevo quinceaños' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Acciones para/ })).not.toBeInTheDocument()
  })

  it('avisa si la invitación expiró, aunque el evento siga activo', async () => {
    renderEvents([{ ...TEST_EVENT, invitacion_expirada: true }, TEST_EVENT_2])

    const expired = within(await card('Amanda Claribel'))
    expect(expired.getByText('Invitación expirada')).toBeInTheDocument()
    expect(expired.getByText('Activo')).toBeInTheDocument()
    expect(
      within(await card('Valentina Ríos')).queryByText('Invitación expirada'),
    ).not.toBeInTheDocument()
  })

  it('asigna planner y anfitrión entre los usuarios que pueden serlo', async () => {
    const { user } = renderEvents([TEST_EVENT])
    server.use(http.get(apiUrl('/usuarios/'), () => HttpResponse.json(TEST_EVENT_PEOPLE)))
    await chooseAction(user, 'Amanda Claribel', 'Asignar responsables')
    const dialog = within(await screen.findByRole('dialog'))

    const host = await dialog.findByLabelText('Anfitrión')
    // Irma ya tiene su quinceaños
    expect(
      within(host)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Sin anfitrión', 'Hugo Paz'])
    await user.selectOptions(dialog.getByLabelText('Planner'), 'Paula Luna')
    await user.selectOptions(host, 'Hugo Paz')
    await user.click(dialog.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Responsables actualizados.')).toBeInTheDocument()
    const updated = within(await card('Amanda Claribel'))
    expect(await updated.findByText('Planner: Paula Luna')).toBeInTheDocument()
    expect(updated.getByText('Anfitrión: Hugo Paz')).toBeInTheDocument()
  })

  it('al asignar, muestra el error del backend en su campo o en el diálogo', async () => {
    const { user } = renderEvents([TEST_EVENT])
    server.use(http.get(apiUrl('/usuarios/'), () => HttpResponse.json(TEST_EVENT_PEOPLE)))
    await chooseAction(user, 'Amanda Claribel', 'Asignar responsables')
    const dialog = within(await screen.findByRole('dialog'))
    await user.selectOptions(await dialog.findByLabelText('Planner'), 'Paula Luna')

    failWith('patch', '/eventos/:id/', 400, {
      error: 'Revisa los datos.',
      errores: { planner_id: ['Ese usuario está desactivado.'] },
    })
    await user.click(dialog.getByRole('button', { name: 'Guardar' }))
    expect(await dialog.findByText('Ese usuario está desactivado.')).toBeInTheDocument()

    failWith('patch', '/eventos/:id/', 409, {
      error: 'Paula ya tiene 5 quinceaños.',
      motivo: 'limite_eventos',
    })
    await user.click(dialog.getByRole('button', { name: 'Guardar' }))
    expect(await dialog.findByText('Paula ya tiene 5 quinceaños.')).toBeInTheDocument()
  })

  it('desvincula al anfitrión tras confirmar', async () => {
    const { user } = renderEvents(
      [{ ...TEST_EVENT, anfitrion: { id: '30', name: 'Hugo Paz' } }],
      'planner',
    )
    await chooseAction(user, 'Amanda Claribel', 'Desvincular anfitrión')
    const dialog = within(await screen.findByRole('alertdialog'))
    await user.click(dialog.getByRole('button', { name: 'Desvincular' }))

    await waitFor(() => expect(screen.queryByText('Anfitrión: Hugo Paz')).not.toBeInTheDocument())
    // Sin anfitrión, se puede crear otro
    expect(await menuOf(user, 'Amanda Claribel')).toContain('Crear anfitrión')
  })

  const SHARED_EVENT: TestEvent = {
    ...TEST_EVENT,
    planner: { id: '12', name: 'Paula Luna' },
    anfitrion: { id: '30', name: 'Hugo Paz' },
  }

  it('el planner lo entrega al anfitrión: avisa que no podrá deshacerlo y sale de su lista', async () => {
    const { user } = renderEvents([SHARED_EVENT, TEST_EVENT_2], 'planner')
    await chooseAction(user, 'Amanda Claribel', 'Desvincular')
    const dialog = within(await screen.findByRole('alertdialog'))

    // Hay que elegir: ninguna opción viene marcada
    expect(dialog.getByRole('button', { name: 'Desvincular' })).toBeDisabled()
    await user.click(dialog.getByRole('radio', { name: /Hugo Paz \(anfitrión\)/ }))
    expect(dialog.getByText('Paula Luna perderá el acceso al confirmar')).toBeInTheDocument()
    expect(dialog.getByText(/No podrás deshacerlo/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Desvincular a Paula Luna' }))

    expect(
      await screen.findByText('Hugo Paz conserva el quinceaños de Amanda Claribel.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: 'Amanda Claribel' })).not.toBeInTheDocument()
    expect(await card('Valentina Ríos')).toBeInTheDocument()
  })

  it('administrador: lo conserva el planner y le indica cómo volver a vincularlos', async () => {
    const { user } = renderEvents([SHARED_EVENT])
    await chooseAction(user, 'Amanda Claribel', 'Desvincular')
    const dialog = within(await screen.findByRole('alertdialog'))
    await user.click(dialog.getByRole('radio', { name: /Paula Luna \(planner\)/ }))
    expect(dialog.getByText(/usa "Asignar responsables"/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Desvincular a Hugo Paz' }))

    const updated = within(await card('Amanda Claribel'))
    await waitFor(() => expect(updated.queryByText('Anfitrión: Hugo Paz')).not.toBeInTheDocument())
    expect(updated.getByText('Planner: Paula Luna')).toBeInTheDocument()
  })

  it('si el anfitrión no puede conservarlo, lo explica en el diálogo', async () => {
    const { user } = renderEvents([SHARED_EVENT])
    failWith('post', '/eventos/:id/desvincular/', 409, {
      error: 'La cuenta de Hugo está desactivada.',
      motivo: 'anfitrion_no_disponible',
    })
    await chooseAction(user, 'Amanda Claribel', 'Desvincular')
    const dialog = within(await screen.findByRole('alertdialog'))
    await user.click(dialog.getByRole('radio', { name: /Hugo Paz \(anfitrión\)/ }))
    await user.click(dialog.getByRole('button', { name: 'Desvincular a Paula Luna' }))

    expect(await dialog.findByText('La cuenta de Hugo está desactivada.')).toBeInTheDocument()
  })

  it('el anfitrión con planner no puede desvincular: solo solicitarlo', async () => {
    const { user } = renderEvents([SHARED_EVENT], 'anfitrion')
    expect(await menuOf(user, 'Amanda Claribel')).toEqual(['Solicitar desvinculación'])
  })

  it('crea al anfitrión de un quinceaños, sin elegir rol ni evento', async () => {
    const { user } = renderEvents([TEST_EVENT], 'planner')
    const bodies: unknown[] = []
    server.use(
      http.post(apiUrl('/usuarios/'), async ({ request }) => {
        bodies.push(await request.clone().json())
      }),
    )
    await chooseAction(user, 'Amanda Claribel', 'Crear anfitrión')
    const dialog = within(await screen.findByRole('dialog', { name: 'Crear anfitrión' }))
    expect(dialog.getByText(/Tendrá acceso al quinceaños de Amanda Claribel/)).toBeInTheDocument()
    expect(dialog.queryByLabelText('Rol')).not.toBeInTheDocument()
    expect(dialog.queryByLabelText('Quinceaños')).not.toBeInTheDocument()

    await user.type(dialog.getByLabelText('Usuario'), 'hugo')
    await user.type(dialog.getByLabelText('Nombres'), 'Hugo')
    await user.type(dialog.getByLabelText('Apellidos'), 'Paz')
    await user.type(dialog.getByLabelText('Correo'), 'hugo@example.com')
    await user.click(dialog.getByRole('button', { name: 'Crear e invitar' }))

    expect(await screen.findByText('Creamos el usuario hugo.')).toBeInTheDocument()
    expect(bodies).toEqual([
      {
        username: 'hugo',
        nombres: 'Hugo',
        apellidos: 'Paz',
        email: 'hugo@example.com',
        rol: 'anfitrion',
        evento: 1,
      },
    ])
  })

  it('sin eventos ni permiso para crear, lo explica', async () => {
    renderEvents([], 'cliente')

    expect(
      await screen.findByText('Cuando te den acceso a uno, aparecerá aquí.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nuevo quinceaños' })).not.toBeInTheDocument()
  })

  it('crea un evento solo con el nombre, que es obligatorio', async () => {
    const { user } = renderEvents([TEST_EVENT])
    await user.click(await screen.findByRole('button', { name: 'Nuevo quinceaños' }))
    const dialog = within(await screen.findByRole('dialog'))

    await user.click(dialog.getByRole('button', { name: 'Crear quinceaños' }))
    expect(await dialog.findByText('Ingresa el nombre de la quinceañera')).toBeInTheDocument()

    await user.type(dialog.getByLabelText('Nombre de la quinceañera'), 'Lucía Paz')
    await user.click(dialog.getByRole('button', { name: 'Crear quinceaños' }))
    expect(await screen.findByText('Creamos el quinceaños de Lucía Paz.')).toBeInTheDocument()
    // Sin fecha: se guardó en null, no como texto vacío
    const created = within(await card('Lucía Paz'))
    expect(created.getByText('Sin fecha')).toBeInTheDocument()
  })

  it('valida el enlace del mapa y marca el campo que rechaza el backend', async () => {
    const { user } = renderEvents([TEST_EVENT])
    await chooseAction(user, 'Amanda Claribel', 'Editar')
    const dialog = within(await screen.findByRole('dialog'))

    await user.type(dialog.getByLabelText('Enlace del mapa'), 'javascript:alert(1)')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    expect(
      await dialog.findByText('Ingresa un enlace que empiece con https://'),
    ).toBeInTheDocument()

    failWith('patch', '/eventos/:id/', 400, {
      error: 'Revisa los datos.',
      errores: { lugar_nombre: ['Es demasiado largo.'] },
    })
    await user.clear(dialog.getByLabelText('Enlace del mapa'))
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    expect(await dialog.findByText('Es demasiado largo.')).toBeInTheDocument()
    expect(dialog.getByLabelText('Lugar')).toHaveAttribute('aria-invalid', 'true')
  })

  it('edita un evento partiendo de sus datos', async () => {
    const { user } = renderEvents([TEST_EVENT])
    await chooseAction(user, 'Amanda Claribel', 'Editar')
    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByLabelText('Fecha')).toHaveValue('2026-12-21')
    expect(dialog.getByLabelText('Hora')).toHaveValue('20:00')
    const name = dialog.getByLabelText('Nombre de la quinceañera')
    await user.clear(name)
    await user.type(name, 'Amanda Ruiz')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))

    expect(await card('Amanda Ruiz')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('guarda el contenido de la tarjeta y lo muestra al volver a editar', async () => {
    const { user } = renderEvents([TEST_EVENT])
    await chooseAction(user, 'Amanda Claribel', 'Editar')
    let dialog = within(await screen.findByRole('dialog'))

    await user.type(dialog.getByLabelText('Nombre completo de la quinceañera'), 'Amanda Ruiz Paz')
    await user.type(dialog.getByLabelText('Padres'), 'Rosa Paz{Enter}Juan Ruiz')
    await user.type(dialog.getByLabelText('Referencia'), 'Frente al parque')
    await user.selectOptions(dialog.getByLabelText('Modo'), 'Obligatorio')
    await user.type(dialog.getByLabelText('Titular del Yape'), 'Rosa Paz')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    expect(await dialog.findByText('Ingresa el número de Yape del titular')).toBeInTheDocument()

    await user.type(dialog.getByLabelText('Número de Yape'), '+51 987-654 321')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await chooseAction(user, 'Amanda Claribel', 'Editar')
    dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByLabelText('Nombre completo de la quinceañera')).toHaveValue(
      'Amanda Ruiz Paz',
    )
    expect(dialog.getByLabelText('Padres')).toHaveValue('Rosa Paz\nJuan Ruiz')
    expect(dialog.getByLabelText('Referencia')).toHaveValue('Frente al parque')
    expect(dialog.getByLabelText('Modo')).toHaveValue('obligatorio')
    expect(dialog.getByLabelText('Número de Yape')).toHaveValue('987654321')

    // Para quitar el Yape se vacían los dos
    await user.clear(dialog.getByLabelText('Número de Yape'))
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    expect(await dialog.findByText('Ingresa el número de Yape del titular')).toBeInTheDocument()
    await user.clear(dialog.getByLabelText('Titular del Yape'))
    await waitFor(() =>
      expect(dialog.queryByText('Ingresa el número de Yape del titular')).not.toBeInTheDocument(),
    )
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('un titular de Yape guardado sin número no impide editar lo demás', async () => {
    const { user } = renderEvents([{ ...TEST_EVENT, yape_titular: 'Rosa Paz' }])
    await chooseAction(user, 'Amanda Claribel', 'Editar')
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Padrinos'), 'Eva Soto')
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('explica cuándo ve el invitado el regalo', async () => {
    const { user } = renderEvents([TEST_EVENT])
    await user.click(await screen.findByRole('button', { name: 'Nuevo quinceaños' }))
    const dialog = within(await screen.findByRole('dialog'))

    expect(dialog.getByText(/el modo solo no muestra nada/)).toBeInTheDocument()
    expect(dialog.getByText(/después de verificar su código/)).toBeInTheDocument()
    await user.selectOptions(dialog.getByLabelText('Modo'), 'Sin regalo')
    expect(dialog.getByText(/el invitado no ve nada de esta sección/)).toBeInTheDocument()
  })

  it.each([
    ['nombre_completo_quinceanera', 'Nombre completo de la quinceañera'],
    ['padres', 'Padres'],
    ['padrinos', 'Padrinos'],
    ['lugar_referencia', 'Referencia'],
    ['lugar_referencia_maps_url', 'Enlace del mapa de la referencia'],
    ['regalo_modo', 'Modo'],
    ['regalo_texto', 'Texto del regalo'],
    ['yape_titular', 'Titular del Yape'],
    ['yape_numero', 'Número de Yape'],
  ])('muestra junto a su campo lo que el backend rechaza en %s', async (field, label) => {
    const { user } = renderEvents([TEST_EVENT])
    failWith('patch', '/eventos/:id/', 400, {
      error: 'Revisa los datos.',
      errores: { [field]: ['No es válido.'] },
    })
    await chooseAction(user, 'Amanda Claribel', 'Editar')
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'Guardar cambios' }))

    expect(await dialog.findByText('No es válido.')).toBeInTheDocument()
    expect(dialog.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
    expect(dialog.getByLabelText(label)).toHaveFocus()
  })

  it('al crear, el límite de eventos se explica en el formulario', async () => {
    const { user } = renderEvents([TEST_EVENT])
    failWith('post', '/eventos/', 409, {
      error: 'Tienes 5 quinceaños.',
      motivo: 'limite_eventos',
    })
    await user.click(await screen.findByRole('button', { name: 'Nuevo quinceaños' }))
    const dialog = within(await screen.findByRole('dialog'))
    await user.type(dialog.getByLabelText('Nombre de la quinceañera'), 'Lucía')
    await user.click(dialog.getByRole('button', { name: 'Crear quinceaños' }))

    expect(await dialog.findByText('Llegaste al límite de quinceaños')).toBeInTheDocument()
    expect(dialog.getByText('Tienes 5 quinceaños.')).toBeInTheDocument()
  })

  it('archiva y reabre; si no se puede reabrir, avisa', async () => {
    const { user } = renderEvents([TEST_EVENT])

    await chooseAction(user, 'Amanda Claribel', 'Archivar')
    expect(await within(await card('Amanda Claribel')).findByText('Archivado')).toBeInTheDocument()

    failWith('patch', '/eventos/:id/', 403, {
      error: 'No tienes permiso para esta acción.',
      motivo: 'sin_permiso',
    })
    await chooseAction(user, 'Amanda Claribel', 'Reabrir')
    expect(await screen.findByText('No tienes permiso para esta acción.')).toBeInTheDocument()
    expect(within(await card('Amanda Claribel')).getByText('Archivado')).toBeInTheDocument()
  })

  it('elimina uno sin invitados tras confirmar', async () => {
    const { user } = renderEvents([TEST_EVENT_2, TEST_EVENT])

    await chooseAction(user, 'Valentina Ríos', 'Eliminar')
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.queryByRole('textbox')).not.toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: 'Valentina Ríos' })).not.toBeInTheDocument(),
    )
  })

  it('con invitados, explica qué pasa y exige escribir el nombre', async () => {
    const { user } = renderEvents([TEST_EVENT], 'planner')

    await chooseAction(user, 'Amanda Claribel', 'Eliminar')
    const dialog = within(await screen.findByRole('alertdialog'))
    expect(dialog.getByText(/sus 3 invitados dejarán de verse/)).toBeInTheDocument()
    expect(dialog.getByText(/Solo el equipo de XVals puede recuperarlo/)).toBeInTheDocument()

    await user.type(dialog.getByRole('textbox'), 'Amanda')
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
    expect(await dialog.findByText('El nombre no coincide')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Amanda Claribel', hidden: true })).toBeVisible()

    await user.type(dialog.getByRole('textbox'), '  claribel ')
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
    expect(await screen.findByText('Aún no tienes un quinceaños')).toBeInTheDocument()
  })

  it('si no se puede eliminar, muestra el error del backend', async () => {
    const { user } = renderEvents([TEST_EVENT_2])
    failWith('delete', '/eventos/:id/', 403, {
      error: 'Lo gestiona su planner.',
      motivo: 'evento_con_planner',
    })

    await chooseAction(user, 'Valentina Ríos', 'Eliminar')
    const dialog = within(await screen.findByRole('alertdialog'))
    await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
    expect(await dialog.findByText('Lo gestiona su planner.')).toBeInTheDocument()
  })

  describe('eliminados', () => {
    async function openRestore(events: TestEvent[], name: string) {
      const utils = renderEvents(events)
      const { user } = utils
      await chooseAction(user, name, 'Eliminar')
      const dialog = within(await screen.findByRole('alertdialog'))
      await user.click(dialog.getByRole('button', { name: 'Eliminar' }))
      await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
      await user.click(await screen.findByRole('button', { name: 'Eliminados' }))
      const deleted = within(await card(name))
      expect(deleted.getByText(/Eliminado el .* por Ana Pérez/)).toBeInTheDocument()
      await user.click(deleted.getByRole('button', { name: `Restaurar ${name}` }))
      return { ...utils, dialog: within(await screen.findByRole('dialog')) }
    }

    it('muestra quién y cuándo, y restaura', async () => {
      const { user, dialog } = await openRestore([TEST_EVENT_2, TEST_EVENT], 'Valentina Ríos')
      expect(screen.getByText('B9TR')).toBeInTheDocument()

      await user.click(dialog.getByRole('button', { name: 'Restaurar' }))
      expect(await screen.findByText('No hay quinceaños eliminados')).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Quinceaños' }))
      expect(await card('Valentina Ríos')).toBeInTheDocument()
    })

    it.each([
      ['limite_eventos', 'Planner', 'planner_id', 'Paula Luna'],
      ['planner_no_disponible', 'Planner', 'planner_id', 'Paula Luna'],
      ['anfitrion_con_evento', 'Anfitrión', 'anfitrion_id', 'Hugo Paz'],
      ['anfitrion_no_disponible', 'Anfitrión', 'anfitrion_id', 'Hugo Paz'],
    ])('ante %s, deja elegir a otra persona', async (motivo, label, field, other) => {
      server.use(http.get(apiUrl('/usuarios/'), () => HttpResponse.json(TEST_EVENT_PEOPLE)))
      const { user, dialog } = await openRestore(
        [
          {
            ...TEST_EVENT_2,
            planner: { id: '90', name: 'Planner Anterior' },
            anfitrion: { id: '91', name: 'Anfitrión Anterior' },
          },
        ],
        'Valentina Ríos',
      )
      expect(dialog.queryByRole('combobox')).not.toBeInTheDocument()

      const bodies: unknown[] = []
      server.use(
        http.post(apiUrl('/eventos/:id/restaurar/'), async ({ request }) => {
          bodies.push(await request.json())
          return HttpResponse.json({ error: 'No se puede restaurar así.', motivo }, { status: 409 })
        }),
      )
      await user.click(dialog.getByRole('button', { name: 'Restaurar' }))
      expect(await dialog.findByText('No se puede restaurar así.')).toBeInTheDocument()
      expect(dialog.getAllByRole('combobox')).toHaveLength(1)

      // Sin nadie y, después, con otra persona
      await user.click(dialog.getByRole('button', { name: 'Restaurar' }))
      await waitFor(() => expect(bodies).toHaveLength(2))
      await dialog.findByRole('option', { name: other })
      await user.selectOptions(dialog.getByLabelText(label), other)
      await user.click(dialog.getByRole('button', { name: 'Restaurar' }))
      await waitFor(() => expect(bodies).toHaveLength(3))
      const id = TEST_EVENT_PEOPLE.find((person) => person.name === other)?.id
      expect(bodies).toEqual([{}, { [field]: null }, { [field]: id }])
    })

    it('sin permiso para restaurar (o si no llega), no se ofrece', async () => {
      renderEvents([TEST_EVENT], 'planner')

      await card('Amanda Claribel')
      expect(await screen.findByText(/Tienes 1 de 5/)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Eliminados' })).not.toBeInTheDocument()
    })
  })

  it('avisa si la invitación web de un quinceaños no está publicada', async () => {
    renderEvents([
      { ...TEST_EVENT, invitacion_web: 'sin_tarjeta' },
      { ...TEST_EVENT_2, invitacion_web: 'retirada' },
    ])

    expect(
      within(await card('Amanda Claribel')).getByText('Invitación web sin publicar'),
    ).toBeInTheDocument()
    expect(
      within(await card('Valentina Ríos')).getByText('Invitación web retirada'),
    ).toBeInTheDocument()
  })

  it('muestra el identificador público al editar', async () => {
    const { user } = renderEvents([TEST_EVENT])
    await chooseAction(user, 'Amanda Claribel', 'Editar')

    expect(await screen.findByText(TEST_EVENT.uuid_publico!)).toBeInTheDocument()
  })

  it('muestra la referencia en la tarjeta y al editar, sin poder cambiarla', async () => {
    const { user } = renderEvents([TEST_EVENT, { ...TEST_EVENT_2, referencia: '' }])
    expect(within(await card('Amanda Claribel')).getByText('KX7M')).toBeInTheDocument()
    expect(within(await card('Valentina Ríos')).queryByText(/Ref\./)).not.toBeInTheDocument()

    await chooseAction(user, 'Amanda Claribel', 'Editar')
    const dialog = within(await screen.findByRole('dialog'))
    expect(dialog.getByText('KX7M')).toBeInTheDocument()
    expect(dialog.queryByDisplayValue('KX7M')).not.toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Copiar la referencia KX7M' }))
    expect(await navigator.clipboard.readText()).toBe('KX7M')
  })

  it('si la lista no carga, muestra el error y permite reintentar', async () => {
    const { user } = renderEvents([TEST_EVENT])
    server.use(
      http.get(
        apiUrl('/eventos/'),
        () => HttpResponse.json({ error: 'Falla temporal.' }, { status: 500 }),
        { once: true },
      ),
    )

    expect(await screen.findByText('Falla temporal.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await card('Amanda Claribel')).toBeInTheDocument()
  })
})
