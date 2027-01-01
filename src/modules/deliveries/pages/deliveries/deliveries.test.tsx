import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { Toaster } from 'sonner'
import { beforeEach, describe, expect, it } from 'vitest'

import { queryClient } from '@/app/query-client'
import { env } from '@/shared/constants/env'
import { eventHandlersWith, TEST_EVENT } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { DeliveriesPage } from './deliveries'

const api = (path: string) => `${env.VITE_API_URL}${path}`

/** Respuesta de una tanda de un lote de 3. */
const batchOf = (sent: number, extra: object = {}) => ({
  total_procesados: 1,
  enviados_exitosos: 1,
  fallidos: 0,
  dudosos: 0,
  lote: 9,
  tipo: 'invitacion',
  terminado: sent === 3,
  pendientes: 3 - sent,
  acumulado: { enviados: sent, fallidos: 0, dudosos: 0 },
  detenido: null,
  detalles: [],
  ...extra,
})

describe('DeliveriesPage', () => {
  // El envío masivo exige `deliveries.send`: rol conocido desde el inicio.
  beforeEach(() => {
    queryClient.clear()
    loginAs('superadmin')
  })

  it('muestra el historial y filtra los fallidos', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    expect(await screen.findByText('3 registros · 1 fallidos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Fallidos' }))

    expect(screen.getByText('[131026] Número inválido')).toBeInTheDocument()
    expect(screen.queryByText('Ana Torres')).not.toBeInTheDocument()
  })

  it('muestra la referencia del invitado y busca por ella', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)
    expect(await screen.findByText('4F2K')).toBeInTheDocument()

    const search = screen.getByLabelText('Buscar envíos')
    expect(search).toHaveAttribute('placeholder', 'Buscar destinatario, destino o referencia')
    await user.type(search, 'KX7M-9WPD')
    expect(screen.getAllByText('9WPD')).toHaveLength(2)
    expect(screen.queryByText('4F2K')).not.toBeInTheDocument()
    await user.clear(search)
  })

  it('el envío masivo pide confirmación y muestra el resumen', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    await user.click(screen.getByRole('button', { name: 'Enviar por correo a pendientes' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Enviar la invitación por correo solo a los pendientes (sin respuesta) entre los participantes con correo que aún no la recibieron?',
    )

    // Aviso previo: Bruno (pendiente) tiene la invitación bloqueada por datos incompletos
    expect(
      await screen.findByText(
        '1 participante tiene la invitación bloqueada por datos incompletos y se omitirá.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('1 envío(s) fallaron')).toBeInTheDocument()
    expect(screen.getByText(/El correo registrado no es válido/)).toBeInTheDocument()
    expect(screen.getByText('3 omitidos sin correo.')).toBeInTheDocument()
    expect(screen.getByText('1 omitido (datos incompletos).')).toBeInTheDocument()
  })

  it('volver a enviarla hay que pedirlo: dice a cuántos les llegará otra vez', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/enviar-masivo-correo/`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({ total_procesados: 1, enviados_exitosos: 1, fallidos: 0 })
      }),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await user.click(screen.getByRole('radio', { name: /Todos/ }))
    await user.click(screen.getByRole('checkbox', { name: /Omitir a quienes ya la recibieron/ }))
    await user.click(screen.getByRole('button', { name: 'Enviar por correo a todos' }))

    // Solo Carla tiene un correo enviado
    expect(
      await screen.findByText('A 1 invitado que ya la recibió le llegará otra vez.'),
    ).toBeInTheDocument()
    expect(bodies).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Enviar otra vez' }))
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0]).toMatchObject({ destinatarios: 'todos', omitir_enviados: false })
  })

  it('si no queda nadie nuevo, lo explica en vez de mostrar ceros', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(`${env.VITE_API_URL}/invitados/enviar-masivo-correo/`, async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json({
          total_procesados: 0,
          enviados_exitosos: 0,
          fallidos: 0,
          omitidos_ya_enviados: 40,
        })
      }),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await user.click(screen.getByRole('button', { name: 'Enviar por correo a pendientes' }))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    expect(await screen.findByText('No se envió ningún correo')).toBeInTheDocument()
    expect(screen.getByText(/No queda nadie nuevo a quien enviarla/)).toBeInTheDocument()
    expect(screen.getByText('40 omitidos: ya lo habían recibido.')).toBeInTheDocument()
    expect(screen.queryByText('Procesados')).not.toBeInTheDocument()
    expect(bodies[0]).toMatchObject({ omitir_enviados: true })
  })

  it('el envío masivo refleja los filtros en el botón y en la confirmación', async () => {
    const { user } = renderWithProviders(<DeliveriesPage />)

    // Solo sale por correo: no hay canal que elegir
    expect(screen.queryByRole('radio', { name: /WhatsApp|Correo/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: /Todos/ }))
    expect(
      screen.getByRole('checkbox', { name: /Omitir a quienes ya la recibieron por correo/ }),
    ).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Enviar por correo a todos' }))

    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      '¿Enviar la invitación por correo a todos los participantes con correo que aún no la recibieron?',
    )
  })
})

describe('DeliveriesPage · envío por tandas', () => {
  /** Responde en orden, una por petición; la última se repite. */
  const inOrder = (...responses: (() => Response)[]) => {
    let index = 0
    return () => responses[Math.min(index++, responses.length - 1)]()
  }

  const send = async (user: ReturnType<typeof renderWithProviders>['user']) => {
    await user.click(screen.getByRole('button', { name: 'Enviar por correo a pendientes' }))
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
  }

  beforeEach(() => {
    queryClient.clear()
    loginAs('superadmin')
  })

  it('pide tandas hasta terminar y resume todo el lote', async () => {
    server.use(
      http.post(api('/invitados/enviar-masivo-correo/'), () => HttpResponse.json(batchOf(1))),
      http.post(
        api('/envios/lotes/9/continuar/'),
        inOrder(
          () => HttpResponse.json(batchOf(2)),
          () => HttpResponse.json(batchOf(3)),
        ),
      ),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await send(user)

    const processed = (await screen.findByText('Procesados')).parentElement
    expect(processed).toHaveTextContent('Procesados3')
    expect(screen.queryByRole('button', { name: 'Detener' })).not.toBeInTheDocument()
  })

  it('al detener, termina la tanda en curso y se puede continuar', async () => {
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    server.use(
      http.post(api('/invitados/enviar-masivo-correo/'), async () => {
        await gate
        return HttpResponse.json(batchOf(1))
      }),
      http.post(api('/envios/lotes/9/continuar/'), () => HttpResponse.json(batchOf(3))),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await send(user)
    expect(await screen.findByText('Enviando… No cierres esta pestaña')).toBeInTheDocument()
    expect(screen.getByText(/la tanda en curso termina de enviarse/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Detener' }))
    expect(screen.getByText('Deteniendo el envío…')).toBeInTheDocument()
    release()

    expect(await screen.findByText('Envío en pausa')).toBeInTheDocument()
    expect(screen.getByText('1 de 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar envío' }))
    expect(await screen.findByText('Procesados')).toBeInTheDocument()
  })

  it('si el proveedor corta, se pausa con el motivo y una cuenta regresiva', async () => {
    let requests = 0
    server.use(
      http.post(api('/invitados/enviar-masivo-correo/'), () =>
        HttpResponse.json(
          batchOf(1, { detenido: { motivo: 'limite_proveedor', error: 'x', reintentar_en: 60 } }),
        ),
      ),
      http.post(api('/envios/lotes/9/continuar/'), () => {
        requests++
        return HttpResponse.json(batchOf(3))
      }),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await send(user)

    expect(
      await screen.findByText('El servicio de correo llegó a su límite de envíos'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar envío' })).toBeDisabled()
    expect(screen.getByText(/Disponible en/)).toBeInTheDocument()
    // Sin reintentos por su cuenta
    expect(requests).toBe(0)
  })

  it('si se pierde la primera respuesta, repite la petición con la misma clave', async () => {
    const keys: unknown[] = []
    const respond = inOrder(
      () => HttpResponse.error(),
      () => HttpResponse.json(batchOf(3)),
    )
    server.use(
      http.post(api('/invitados/enviar-masivo-correo/'), async ({ request }) => {
        keys.push(((await request.json()) as { clave: string }).clave)
        return respond()
      }),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await send(user)

    expect(await screen.findByText('Se perdió la conexión con el servidor')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Continuar envío' }))
    expect(await screen.findByText('Procesados')).toBeInTheDocument()
    expect(keys).toHaveLength(2)
    expect(keys[0]).toBe(keys[1])
  })

  it('a los dudosos no los cuenta como enviados ni como fallidos, ni los reintenta', async () => {
    const bodies: unknown[] = []
    server.use(
      http.post(api('/invitados/enviar-masivo-correo/'), async ({ request }) => {
        bodies.push(await request.json())
        return HttpResponse.json(
          batchOf(3, {
            total_procesados: 3,
            fallidos: 1,
            dudosos: 1,
            acumulado: { enviados: 1, fallidos: 1, dudosos: 1 },
            detalles: [
              {
                invitado_id: 2,
                nombre: 'Bruno Díaz',
                resultado: { success: false, dudoso: true },
              },
              {
                invitado_id: 3,
                nombre: 'Carla Ruiz',
                resultado: { success: false, code: 'INVALID_EMAIL' },
              },
            ],
          }),
        )
      }),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await send(user)

    expect(
      await screen.findByText('1 sin confirmar: no sabemos si el correo llegó'),
    ).toBeInTheDocument()
    expect(screen.getByText('1 envío(s) fallaron')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar los fallidos' }))
    await waitFor(() => expect(bodies).toHaveLength(2))
    expect(bodies[1]).toMatchObject({ invitado_ids: [3], omitir_enviados: false })
  })

  it.each([
    ['termina', {}],
    ['queda en pausa', { terminado: false, pendientes: 1, detenido: { motivo: 'x' } }],
  ])(
    'avisa al salir de la página solo mientras envía: no cuando %s, aunque se refresquen las listas',
    async (_case, extra) => {
      const asksBeforeLeaving = () =>
        !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
      let answer = () => {}
      const answered = new Promise<void>((resolve) => {
        answer = resolve
      })
      let refreshes = 0
      server.use(
        http.post(api('/invitados/enviar-masivo-correo/'), async () => {
          await answered
          // Desde aquí las listas no terminan de refrescarse
          server.use(
            http.get(api('/invitados/'), () => {
              refreshes++
              return new Promise<Response>(() => {})
            }),
          )
          return HttpResponse.json(batchOf(3, extra))
        }),
      )
      const { user } = renderWithProviders(<DeliveriesPage />)
      expect(asksBeforeLeaving()).toBe(false)
      await send(user)
      await waitFor(() => expect(asksBeforeLeaving()).toBe(true))

      answer()
      await waitFor(() => expect(refreshes).toBeGreaterThan(0))
      await waitFor(() => expect(asksBeforeLeaving()).toBe(false))
    },
  )

  it('si solo falta lo que envía otra petición, explica la espera', async () => {
    server.use(
      http.post(api('/invitados/enviar-masivo-correo/'), () =>
        HttpResponse.json(batchOf(2, { en_curso: 1 })),
      ),
    )
    const { user } = renderWithProviders(<DeliveriesPage />)
    await send(user)

    expect(await screen.findByText('Terminando los últimos envíos…')).toBeInTheDocument()
    expect(screen.getByText(/1 correo está en camino desde otra pestaña/)).toBeInTheDocument()
    expect(screen.getByText('2 de 3')).toBeInTheDocument()
  })

  it('al entrar, ofrece continuar los envíos que quedaron a medias', async () => {
    const pending = inOrder(
      () =>
        HttpResponse.json([
          {
            id: 9,
            tipo: 'cancelacion',
            creado_en: '2026-12-29T15:00:00Z',
            pendientes: 2,
            acumulado: { enviados: 1, fallidos: 0, dudosos: 0 },
          },
        ]),
      () => HttpResponse.json([]),
    )
    server.use(
      http.get(api('/envios/lotes/'), pending),
      http.post(api('/envios/lotes/9/continuar/'), () =>
        HttpResponse.json(batchOf(3, { tipo: 'cancelacion', omitidos_sin_contacto: 0 })),
      ),
    )
    const { user } = renderWithProviders(
      <>
        <DeliveriesPage />
        <Toaster />
      </>,
    )
    await user.click(await screen.findByRole('button', { name: 'Continuar: Aviso de cancelación' }))

    expect(await screen.findByText('Aviso de cancelación: envío terminado')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Envíos sin terminar')).not.toBeInTheDocument())
  })
})

describe('DeliveriesPage · cliente', () => {
  it('ve el historial en solo lectura, sin envío masivo', async () => {
    loginAs('cliente')
    renderWithProviders(<DeliveriesPage />)

    expect(await screen.findByText('3 registros · 1 fallidos')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Enviar por/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Envío masivo')).not.toBeInTheDocument()
  })
})

describe('DeliveriesPage · invitación web sin publicar', () => {
  const renderPage = () =>
    renderWithProviders(
      <>
        <DeliveriesPage />
        <Toaster />
      </>,
      // El cliente de la app: notifica los errores de mutaciones con un toast
      { queryClient, initialEntries: ['/quinceanos/1/envios'] },
    )
  const sendButton = () => screen.findByRole('button', { name: 'Enviar por correo a pendientes' })

  beforeEach(() => {
    queryClient.clear()
    loginAs('superadmin')
  })

  it('no deja enviar ni continuar lo que lleva a la invitación; el aviso de cancelación, sí', async () => {
    const pending = (id: number, tipo: string) => ({
      id,
      tipo,
      creado_en: '2026-12-30T15:00:00Z',
      pendientes: 2,
      acumulado: { enviados: 1, fallidos: 0, dudosos: 0 },
    })
    server.use(
      ...eventHandlersWith([{ ...TEST_EVENT, invitacion_web: 'sin_tarjeta' }]),
      http.get(api('/envios/lotes/'), () =>
        HttpResponse.json([pending(8, 'invitacion'), pending(9, 'cancelacion')]),
      ),
    )
    renderPage()

    expect(await screen.findByText(/todavía no está publicada/)).toBeInTheDocument()
    expect(await sendButton()).toBeDisabled()
    expect(await screen.findByRole('button', { name: 'Continuar: Invitación' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Continuar: Aviso de cancelación' })).toBeEnabled()
  })

  it('si la retiran mientras tanto, muestra el motivo y deja de ofrecer el envío', async () => {
    server.use(...eventHandlersWith([TEST_EVENT]))
    const { user } = renderPage()
    await user.click(await sendButton())
    server.use(
      ...eventHandlersWith([{ ...TEST_EVENT, invitacion_web: 'retirada' }]),
      http.post(api('/invitados/enviar-masivo-correo/'), () =>
        HttpResponse.json(
          { error: 'El enlace no abriría.', motivo: 'enlace_no_disponible' },
          { status: 409 },
        ),
      ),
    )
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: /Enviar/ }),
    )

    expect(await screen.findByText('El enlace no abriría.')).toBeInTheDocument()
    expect(await screen.findByText(/fue retirada/)).toBeInTheDocument()
    expect(await sendButton()).toBeDisabled()
  })

  it('si la retiran a mitad del envío, queda en pausa y dice por qué', async () => {
    server.use(
      ...eventHandlersWith([TEST_EVENT]),
      http.post(api('/invitados/enviar-masivo-correo/'), () =>
        HttpResponse.json(
          batchOf(1, {
            terminado: false,
            pendientes: 2,
            detenido: {
              motivo: 'enlace_no_disponible',
              error: 'El enlace no abriría.',
              reintentar_en: null,
            },
          }),
        ),
      ),
    )
    const { user } = renderPage()
    await user.click(await sendButton())
    await user.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: /Enviar/ }),
    )

    expect(
      await screen.findByText('La invitación web de este quinceaños no está publicada'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Los que faltan quedan pendientes/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar envío' })).toBeEnabled()
  })
})
