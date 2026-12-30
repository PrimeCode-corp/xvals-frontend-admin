import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { toast, Toaster } from 'sonner'
import { afterEach, describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import type { Role } from '@/shared/permissions'
import {
  eventHandlersWith,
  TEST_EVENT,
  TEST_EVENT_2,
  TEST_UNLINK_REQUEST,
  type TestEvent,
  withPermissions,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import type { UnlinkRequest } from '../../types/events.schemas'
import { EventsPage } from './events'

const NAME = 'Amanda Claribel'
const SHARED: TestEvent = {
  ...TEST_EVENT,
  planner: { id: '12', name: 'Paula Luna' },
  anfitrion: { id: '30', name: 'Hugo Paz' },
}
const withRequest = (changes: Partial<UnlinkRequest> = {}): TestEvent => ({
  ...SHARED,
  solicitud_desvinculacion: { ...TEST_UNLINK_REQUEST, ...changes },
})

const REJECTED = {
  estado: 'rechazada',
  respuesta: 'Ya pagamos el salón.',
  respondida_en: '2026-12-29T15:00:00Z',
} as const
const REPORTED = {
  ...REJECTED,
  estado: 'reportada',
  reporte: 'No quiere conversar.',
  reportada_en: '2026-12-29T18:00:00Z',
} as const
const REJECTED_BY_TEAM = {
  ...REPORTED,
  estado: 'rechazada',
  respuesta_equipo: 'Conversen primero.',
  respondida_en: '2026-12-30T15:00:00Z',
} as const

function renderEvents(rol: Role, ...events: TestEvent[]) {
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

const card = async () => within(await screen.findByRole('article', { name: NAME }))
const dialog = async (name: string) => within(await screen.findByRole('dialog', { name }))
const buttons = (scope: ReturnType<typeof within>) =>
  scope
    .getAllByRole('button')
    .map((button: HTMLElement) => button.textContent)
    .filter((text: string | null) => text !== 'Close')

async function openRequest(user: User) {
  await user.click((await card()).getByRole('button', { name: 'Ver solicitud' }))
  return dialog('Solicitud de desvinculación')
}

const fail = (step: string, status: number, body: object, onCall?: () => void) =>
  server.use(
    http.post(`${env.VITE_API_URL}/eventos/:id/${step}-desvinculacion/`, () => {
      onCall?.()
      return HttpResponse.json(body, { status })
    }),
  )

describe('Solicitud de desvinculación', () => {
  // Sonner guarda los avisos fuera de React: sin esto pasan a la prueba siguiente
  afterEach(() => {
    toast.dismiss()
  })

  it('el anfitrión la pide: le aclara que no lo desvincula y muestra que sigue pendiente', async () => {
    const { user } = renderEvents('anfitrion', SHARED)
    await user.click(await screen.findByRole('button', { name: `Acciones para ${NAME}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Solicitar desvinculación' }))

    const form = await dialog('Solicitar desvinculación')
    expect(form.getByText('Enviarla no te desvincula')).toBeInTheDocument()
    expect(form.getByText(/Si la acepta, el quinceaños queda contigo/)).toBeInTheDocument()
    await user.type(form.getByLabelText('Motivo'), 'Cambio de planes')
    await user.click(form.getByRole('button', { name: 'Enviar solicitud' }))

    expect(await screen.findByText('Enviamos tu solicitud a Paula Luna.')).toBeInTheDocument()
    expect((await card()).getByText('Pediste desvincularte de Paula Luna')).toBeInTheDocument()
    expect((await card()).getByText('Planner: Paula Luna')).toBeInTheDocument()
    expect((await openRequest(user)).getByText('Cambio de planes')).toBeInTheDocument()
  })

  // Título para quien mira y qué puede hacer en cada estado
  it.each<[Role, string, Partial<UnlinkRequest>, string, string[]]>([
    [
      'anfitrion',
      'pendiente',
      {},
      'Pediste desvincularte de Paula Luna',
      ['Reportar a los administradores'],
    ],
    [
      'anfitrion',
      'rechazada',
      REJECTED,
      'Paula Luna rechazó tu solicitud de desvinculación',
      ['Enviar otra solicitud', 'Reportar a los administradores'],
    ],
    [
      'anfitrion',
      'reportada',
      REPORTED,
      'Los administradores están revisando tu solicitud de desvinculación',
      ['Cerrar'],
    ],
    [
      'anfitrion',
      'rechazada por el equipo',
      REJECTED_BY_TEAM,
      'Los administradores rechazaron tu solicitud de desvinculación',
      ['Enviar otra solicitud'],
    ],
    [
      'planner',
      'pendiente',
      {},
      'Hugo Paz pidió desvincularse de ti',
      ['Rechazar', 'Aceptar y desvincular'],
    ],
    [
      'planner',
      'rechazada',
      REJECTED,
      'Rechazaste la solicitud de desvinculación de Hugo Paz',
      ['Cerrar'],
    ],
    [
      'planner',
      'reportada',
      REPORTED,
      'Hugo Paz reportó su solicitud de desvinculación',
      ['Aceptar y desvincular'],
    ],
    [
      'planner',
      'rechazada por el equipo',
      REJECTED_BY_TEAM,
      'Los administradores rechazaron la solicitud de desvinculación de Hugo Paz',
      ['Cerrar'],
    ],
    ['administrador', 'pendiente', {}, 'Hugo Paz pidió desvincularse de Paula Luna', ['Cerrar']],
    [
      'administrador',
      'rechazada',
      REJECTED,
      'Paula Luna rechazó la solicitud de desvinculación de Hugo Paz',
      ['Cerrar'],
    ],
    [
      'superadmin',
      'reportada',
      REPORTED,
      'Hugo Paz reportó su solicitud de desvinculación',
      ['Rechazar', 'Aceptar y desvincular'],
    ],
    [
      'administrador',
      'rechazada por el equipo',
      REJECTED_BY_TEAM,
      'Los administradores rechazaron la solicitud de desvinculación de Hugo Paz',
      ['Cerrar'],
    ],
  ])('%s, %s', async (rol, _state, request, title, actions) => {
    const { user } = renderEvents(rol, withRequest(request))
    expect(await (await card()).findByText(title)).toBeInTheDocument()

    const detail = await openRequest(user)
    expect(detail.getByText('Prefiero organizarlo con mi familia.')).toBeInTheDocument()
    expect(buttons(detail)).toEqual(actions)
    const texts: [string | null | undefined, boolean][] = [
      [request.respuesta, true],
      // Al planner nunca se le muestra lo que se reportó de él
      [request.reporte, rol !== 'planner'],
      [request.respuesta_equipo, true],
    ]
    for (const [text, visible] of texts) {
      if (text && visible) expect(detail.getByText(text)).toBeInTheDocument()
      else if (text) expect(detail.queryByText(text)).not.toBeInTheDocument()
    }
    if (rol === 'planner') expect(detail.queryByText(/^Reporte a/)).not.toBeInTheDocument()
  })

  it('sin solicitud no hay aviso, y solo el anfitrión puede pedirla', async () => {
    const { user } = renderEvents('planner', SHARED)
    expect((await card()).queryByRole('button', { name: 'Ver solicitud' })).not.toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: `Acciones para ${NAME}` }))
    expect(await screen.findByRole('menuitem', { name: 'Desvincular' })).toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Solicitar desvinculación' }),
    ).not.toBeInTheDocument()
  })

  it('el anfitrión la reporta y queda en revisión', async () => {
    const { user } = renderEvents('anfitrion', withRequest())
    const detail = await openRequest(user)
    await user.click(detail.getByRole('button', { name: 'Reportar a los administradores' }))
    const form = await dialog('Reportar a los administradores')
    expect(form.getByText('Solo puedes reportarla una vez')).toBeInTheDocument()
    // El texto es opcional
    await user.click(form.getByRole('button', { name: 'Reportar' }))

    expect(
      await (await card()).findByText(/Los administradores están revisando/),
    ).toBeInTheDocument()
    expect((await openRequest(user)).getByText('No se agregaron detalles.')).toBeInTheDocument()
  })

  it('el planner la rechaza: la respuesta es obligatoria', async () => {
    const { user } = renderEvents('planner', withRequest())
    await user.click((await openRequest(user)).getByRole('button', { name: 'Rechazar' }))
    const form = await dialog('Rechazar la solicitud')
    const submit = form.getByRole('button', { name: 'Rechazar solicitud' })

    await user.type(form.getByLabelText('Respuesta'), '   ')
    await user.click(submit)
    expect(await form.findByText('Escribe por qué la rechazas')).toBeInTheDocument()

    await user.type(form.getByLabelText('Respuesta'), 'Hablemos antes')
    await user.click(submit)
    expect(
      await (await card()).findByText('Rechazaste la solicitud de desvinculación de Hugo Paz'),
    ).toBeInTheDocument()
  })

  it.each<[Role, string, RegExp]>([
    ['planner', 'Perderás el acceso al confirmar', /No podrás deshacerlo/],
    ['administrador', 'Paula Luna perderá el acceso al confirmar', /usa "Asignar responsables"/],
  ])('%s la acepta: sin elegir, lo conserva el anfitrión', async (rol, title, undo) => {
    const request = rol === 'planner' ? withRequest() : withRequest(REPORTED)
    const { user } = renderEvents(rol, request, TEST_EVENT_2)
    const detail = await openRequest(user)
    await user.click(detail.getByRole('button', { name: 'Aceptar y desvincular' }))
    const unlink = within(await screen.findByRole('alertdialog'))
    expect(unlink.queryByRole('radio')).not.toBeInTheDocument()
    expect(
      unlink.getByText(/Hugo Paz lo conserva porque pidió la desvinculación/),
    ).toBeInTheDocument()
    expect(unlink.getByText(title)).toBeInTheDocument()
    expect(unlink.getByText(undo)).toBeInTheDocument()
    await user.click(unlink.getByRole('button', { name: 'Desvincular a Paula Luna' }))

    if (rol === 'planner') {
      await waitFor(() =>
        expect(screen.queryByRole('article', { name: NAME })).not.toBeInTheDocument(),
      )
    } else {
      await waitFor(() => expect(screen.queryByText('Planner: Paula Luna')).not.toBeInTheDocument())
      expect((await card()).getByText('Anfitrión: Hugo Paz')).toBeInTheDocument()
      expect((await card()).queryByText(/reportó su solicitud/)).not.toBeInTheDocument()
    }
  })

  it('si el anfitrión no puede conservarlo, le dice al planner a quién acudir', async () => {
    const { user } = renderEvents('planner', withRequest())
    server.use(
      http.post(`${env.VITE_API_URL}/eventos/:id/desvincular/`, () =>
        HttpResponse.json(
          { error: 'La cuenta de Hugo está desactivada.', motivo: 'anfitrion_no_disponible' },
          { status: 409 },
        ),
      ),
    )
    const detail = await openRequest(user)
    await user.click(detail.getByRole('button', { name: 'Aceptar y desvincular' }))
    const unlink = within(await screen.findByRole('alertdialog'))
    await user.click(unlink.getByRole('button', { name: 'Desvincular a Paula Luna' }))

    expect(await unlink.findByText('La cuenta de Hugo está desactivada.')).toBeInTheDocument()
    expect(unlink.getByText('Pide a la administración que lo resuelva.')).toBeInTheDocument()
  })

  it('rechazada por los administradores, al desvincular se vuelve a elegir', async () => {
    const { user } = renderEvents('planner', withRequest(REJECTED_BY_TEAM))
    await user.click(await screen.findByRole('button', { name: `Acciones para ${NAME}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Desvincular' }))
    expect(within(await screen.findByRole('alertdialog')).getAllByRole('radio')).toHaveLength(2)
  })

  it('si el anfitrión lo pide mientras el planner se lo quedaba, lo dice y no desvincula', async () => {
    const { user } = renderEvents('planner', SHARED)
    await user.click(await screen.findByRole('button', { name: `Acciones para ${NAME}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Desvincular' }))
    const unlink = within(await screen.findByRole('alertdialog'))
    await user.click(unlink.getByRole('radio', { name: /Paula Luna \(planner\)/ }))
    server.use(...eventHandlersWith([withRequest()]))
    await user.click(unlink.getByRole('button', { name: 'Desvincular a Hugo Paz' }))

    expect(await screen.findByText('Lo pidió el anfitrión: lo conserva él.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(
      await (await card()).findByText('Hugo Paz pidió desvincularse de ti'),
    ).toBeInTheDocument()
  })

  const BLOCKED = /no puedes eliminar el quinceaños/
  // Si puede eliminarlo y si el aviso explica que no
  it.each<[Role, string, TestEvent, boolean, boolean]>([
    ['planner', 'pendiente', withRequest(), false, true],
    ['planner', 'rechazada por el planner', withRequest(REJECTED), false, true],
    ['planner', 'reportada', withRequest(REPORTED), false, true],
    ['planner', 'rechazada por el equipo', withRequest(REJECTED_BY_TEAM), true, false],
    ['planner', 'sin solicitud', SHARED, true, false],
    ['administrador', 'pendiente', withRequest(), true, false],
    ['administrador', 'rechazada por el planner', withRequest(REJECTED), true, false],
    ['superadmin', 'reportada', withRequest(REPORTED), true, false],
    ['anfitrion', 'sin solicitud', SHARED, false, false],
    ['anfitrion', 'rechazada por el planner', withRequest(REJECTED), false, false],
  ])('eliminar: %s, %s', async (rol, _state, event, canDelete, explained) => {
    const { user } = renderEvents(rol, event)
    expect((await card()).queryAllByText(BLOCKED)).toHaveLength(explained ? 1 : 0)
    await user.click(screen.getByRole('button', { name: `Acciones para ${NAME}` }))
    await screen.findAllByRole('menuitem')
    expect(screen.queryAllByRole('menuitem', { name: 'Eliminar' })).toHaveLength(canDelete ? 1 : 0)
  })

  it('si no puede eliminar por otro motivo, no se lo atribuye a la solicitud', async () => {
    loginAs('planner')
    const event = withRequest(REJECTED_BY_TEAM)
    const permisos = { ...withPermissions(event).permisos, eliminar: false }
    renderEvents('planner', { ...event, permisos })
    expect((await card()).getByText(/Los administradores rechazaron/)).toBeInTheDocument()
    expect((await card()).queryByText(BLOCKED)).not.toBeInTheDocument()
  })

  it('si el anfitrión lo pide con el diálogo de eliminar abierto, lo dice y no elimina', async () => {
    const event = { ...SHARED, total_invitados: 0 }
    const { user } = renderEvents('planner', event)
    await user.click(await screen.findByRole('button', { name: `Acciones para ${NAME}` }))
    await user.click(await screen.findByRole('menuitem', { name: 'Eliminar' }))
    const remove = within(await screen.findByRole('alertdialog'))
    server.use(...eventHandlersWith([{ ...withRequest(), total_invitados: 0 }]))
    await user.click(remove.getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('El anfitrión pidió desvincularse.')).toBeInTheDocument()
    expect(screen.getByText(/^No se eliminó\. Actualizamos/)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await (await card()).findByText(BLOCKED)).toBeInTheDocument()
  })

  // El evento pasó a otra persona, o lo eliminaron, con el diálogo abierto
  it.each<[Role, string, 'patch' | 'delete', string | null, string, TestEvent]>([
    ['planner', 'Eliminar', 'delete', 'Eliminar', 'No se eliminó.', SHARED],
    ['planner', 'Editar', 'patch', 'Guardar cambios', 'No se guardó nada.', SHARED],
    ['planner', 'Archivar', 'patch', null, 'No se guardó nada.', SHARED],
    [
      'administrador',
      'Desvincular anfitrión',
      'patch',
      'Desvincular',
      'No se guardó nada.',
      { ...SHARED, planner: null },
    ],
  ])(
    '404 (%s, %s): lo dice y sale de la lista',
    async (rol, action, method, submit, nothing, ev) => {
      const { user } = renderEvents(rol, { ...ev, total_invitados: 0 }, TEST_EVENT_2)
      await user.click(await screen.findByRole('button', { name: `Acciones para ${NAME}` }))
      const item = await screen.findByRole('menuitem', { name: action })
      server.use(
        http[method](`${env.VITE_API_URL}/eventos/:id/`, () =>
          HttpResponse.json(
            { error: 'El quinceaños no existe.', motivo: 'evento_no_encontrado' },
            { status: 404 },
          ),
        ),
        ...eventHandlersWith([TEST_EVENT_2]),
      )
      await user.click(item)
      if (submit) await user.click(await screen.findByRole('button', { name: submit }))

      expect(await screen.findByText('El quinceaños no existe.')).toBeInTheDocument()
      expect(
        screen.getByText(
          `${nothing} Puede que otra persona te haya quitado el acceso o lo haya eliminado.`,
        ),
      ).toBeInTheDocument()
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
        expect(screen.queryByRole('article', { name: NAME })).not.toBeInTheDocument()
      })
      expect(screen.getByRole('article', { name: 'Valentina Ríos' })).toBeInTheDocument()
    },
  )

  it('admite 500 caracteres y no más', async () => {
    const { user } = renderEvents('planner', withRequest())
    await user.click((await openRequest(user)).getByRole('button', { name: 'Rechazar' }))
    const form = await dialog('Rechazar la solicitud')
    const field = form.getByLabelText('Respuesta')

    await user.click(field)
    await user.paste('a'.repeat(501))
    expect(form.getByText('501/500')).toBeInTheDocument()
    await user.click(form.getByRole('button', { name: 'Rechazar solicitud' }))
    expect(await form.findByText('Usa como máximo 500 caracteres')).toBeInTheDocument()

    await user.type(field, '{Backspace}')
    await user.click(form.getByRole('button', { name: 'Rechazar solicitud' }))
    expect(
      await (await card()).findByText('Rechazaste la solicitud de desvinculación de Hugo Paz'),
    ).toBeInTheDocument()
  })

  // Quien mira tenía la pantalla vieja: `now` es lo que hay en el servidor
  it.each<[string, Role, string, TestEvent, TestEvent, string | null]>([
    [
      'solicitud_abierta',
      'anfitrion',
      'solicitar',
      withRequest(REJECTED),
      withRequest(),
      'Pediste desvincularte de Paula Luna',
    ],
    ['sin_vinculo', 'anfitrion', 'solicitar', withRequest(REJECTED), TEST_EVENT, null],
    [
      'ya_reportada',
      'anfitrion',
      'reportar',
      withRequest(),
      withRequest(REPORTED),
      'Los administradores están revisando tu solicitud de desvinculación',
    ],
    ['sin_solicitud', 'planner', 'rechazar', withRequest(), SHARED, null],
    [
      'solicitud_reportada',
      'planner',
      'rechazar',
      withRequest(),
      withRequest(REPORTED),
      'Hugo Paz reportó su solicitud de desvinculación',
    ],
    [
      'solicitud_sin_reportar',
      'administrador',
      'rechazar',
      withRequest(REPORTED),
      withRequest(),
      'Hugo Paz pidió desvincularse de Paula Luna',
    ],
  ])('409 %s: dice qué pasó y actualiza', async (motivo, rol, step, before, now, title) => {
    const { user } = renderEvents(rol, before)
    const detail = await openRequest(user)
    fail(step, 409, { error: `Mensaje de ${motivo}`, motivo }, () =>
      server.use(...eventHandlersWith([now])),
    )
    const [action, submit] = {
      solicitar: ['Enviar otra solicitud', 'Enviar solicitud'],
      reportar: ['Reportar a los administradores', 'Reportar'],
      rechazar: ['Rechazar', 'Rechazar solicitud'],
    }[step] as [string, string]
    await user.click(detail.getByRole('button', { name: action }))
    await user.type(await screen.findByRole('textbox'), 'Un texto')
    await user.click(screen.getByRole('button', { name: submit }))

    expect(await screen.findByText(`Mensaje de ${motivo}`)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    if (title) expect(await (await card()).findByText(title)).toBeInTheDocument()
    else {
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: 'Ver solicitud' })).not.toBeInTheDocument(),
      )
    }
  })

  it('al aceptar, si otra persona ya los separó, lo dice y actualiza', async () => {
    const { user } = renderEvents('planner', withRequest())
    const detail = await openRequest(user)
    await user.click(detail.getByRole('button', { name: 'Aceptar y desvincular' }))
    server.use(
      http.post(`${env.VITE_API_URL}/eventos/:id/desvincular/`, () => {
        server.use(...eventHandlersWith([{ ...SHARED, anfitrion: null }]))
        return HttpResponse.json(
          { error: 'Ya no están vinculados.', motivo: 'sin_vinculo' },
          { status: 409 },
        )
      }),
    )
    const unlink = within(await screen.findByRole('alertdialog'))
    await user.click(unlink.getByRole('button', { name: 'Desvincular a Paula Luna' }))

    expect(await screen.findByText('Ya no están vinculados.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Anfitrión: Hugo Paz')).not.toBeInTheDocument())
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('si ya no ve el quinceaños, lo dice y sale de la lista', async () => {
    const { user } = renderEvents('planner', withRequest(), TEST_EVENT_2)
    await user.click((await openRequest(user)).getByRole('button', { name: 'Rechazar' }))
    await user.type(await screen.findByLabelText('Respuesta'), 'Un texto')
    fail('rechazar', 404, { error: 'El quinceaños no existe.' }, () =>
      server.use(...eventHandlersWith([TEST_EVENT_2])),
    )
    await user.click(screen.getByRole('button', { name: 'Rechazar solicitud' }))

    expect(await screen.findByText('El quinceaños no existe.')).toBeInTheDocument()
    expect(screen.getByText(/te haya quitado el acceso/)).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: NAME })).not.toBeInTheDocument(),
    )
  })

  it('un error del campo se marca y uno pasajero conserva lo escrito', async () => {
    const { user } = renderEvents('planner', withRequest())
    await user.click((await openRequest(user)).getByRole('button', { name: 'Rechazar' }))
    const form = await dialog('Rechazar la solicitud')
    const field = form.getByLabelText('Respuesta')
    const submit = form.getByRole('button', { name: 'Rechazar solicitud' })
    await user.type(field, 'Mi respuesta')

    fail('rechazar', 400, { error: 'Revisa.', errores: { respuesta: ['Texto no permitido.'] } })
    await user.click(submit)
    expect(await form.findByText('Texto no permitido.')).toBeInTheDocument()
    expect(field).toHaveAttribute('aria-invalid', 'true')

    fail('rechazar', 503, { error: 'Servicio no disponible.' })
    await user.click(submit)
    expect(await form.findByText('Servicio no disponible.')).toBeInTheDocument()
    expect(field).toHaveValue('Mi respuesta')
  })

  it('el equipo encuentra las reportadas entre todos los quinceaños', async () => {
    const { user } = renderEvents('administrador', TEST_EVENT_2, withRequest(REPORTED))
    await card()
    await user.click(await screen.findByRole('button', { name: /Reportados\s*1/ }))
    expect(screen.getAllByRole('article')).toHaveLength(1)

    await user.click((await openRequest(user)).getByRole('button', { name: 'Rechazar' }))
    await user.type(await screen.findByLabelText('Respuesta'), 'Conversen')
    await user.click(screen.getByRole('button', { name: 'Rechazar solicitud' }))
    expect(await screen.findByText('No hay solicitudes reportadas')).toBeInTheDocument()
  })
})
