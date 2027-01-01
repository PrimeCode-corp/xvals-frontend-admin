import { act, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { summarizeParticipants } from '@/modules/participants'
import { settingsKeys } from '@/modules/settings'
import {
  ANONYMIZED_PARTICIPANT,
  cancelledParticipantsHandler,
  clientStatusHandler,
  participantsHandlerWith,
  settingsHandlerWith,
  TEST_PARTICIPANTS,
} from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'
import { loginAs } from '@/test/session'

import { DashboardPage } from './dashboard'

/** Tarjeta "Estado del sistema". */
async function findStatusCard() {
  const title = await screen.findByText('Estado del sistema')
  const card = title.closest<HTMLElement>('[data-slot=card]')
  if (!card) throw new Error('No se encontró la tarjeta de estado')
  return within(card)
}

/** Texto de cada lugar donde aparece la etiqueta: la tarjeta KPI y, si la hay, la leyenda. */
function textsOf(label: string) {
  return screen.getAllByText(label).map((el) => el.parentElement?.parentElement?.textContent)
}

describe('DashboardPage', () => {
  it('superadministrador: estado con detalles y accesos rápidos', async () => {
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    const status = await findStatusCard()
    expect(await status.findByText('Plantilla: invitacion_quince')).toBeInTheDocument()
    expect(status.getByText('invitaciones@example.com')).toBeInTheDocument()
    expect(screen.getByText('Accesos rápidos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gestionar invitados' })).toBeInTheDocument()
  })

  it('cliente: resumen y estado general sin identificadores ni acciones que escriban', async () => {
    server.use(clientStatusHandler)
    loginAs('cliente')
    renderWithProviders(<DashboardPage />)

    const status = await findStatusCard()
    expect(await status.findByText('Verificado')).toBeInTheDocument()
    expect(status.getByText('Configurado')).toBeInTheDocument()
    expect(status.getByText('Operativo')).toBeInTheDocument()
    expect(status.queryByText(/Plantilla|Remitente|null|·/)).not.toBeInTheDocument()

    expect(screen.getByText('Pases totales')).toBeInTheDocument()
    expect(screen.queryByText('Accesos rápidos')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver invitados' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gestionar invitados' })).not.toBeInTheDocument()
  })

  it('los cancelados no cuentan en totales, pases, porcentajes ni envíos', async () => {
    server.use(cancelledParticipantsHandler)
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    // Ana cancelada: quedan Bruno (pendiente, 1 pase) y Carla (no asistirá, 3 pases)
    expect(await screen.findByText('1 de 2 respondieron')).toBeInTheDocument()
    expect(textsOf('Pases totales')).toEqual(['Pases totales42 invitados · 2 pases extra'])
    expect(textsOf('Confirmados')[0]).toBe('Confirmados00 invitados · 0 pases extra · 0% del total')
    expect(screen.getByText('1 invitado sin responder · 0 pases extra')).toBeInTheDocument()
    expect(screen.getByText('Pendientes: 1 pase (25%) · 1 invitado')).toBeInTheDocument()
    expect(screen.getByText('No asistirán: 3 pases (75%) · 1 invitado')).toBeInTheDocument()
    // El WhatsApp leído de Ana no suma (el primer bloque de envíos es WhatsApp)
    expect(screen.getAllByText('Enviados')[0].parentElement).toHaveTextContent('Enviados0')
  })
})

describe('DashboardPage · envíos por correo', () => {
  const emailStats = async () => {
    const title = await screen.findByText('Correo electrónico')
    const block = title.parentElement?.parentElement as HTMLElement
    return ['Enviados', 'Fallidos', 'Sin enviar'].map(
      (label) => within(block).getByText(label).parentElement?.textContent,
    )
  }

  it('cuenta solo a quienes tienen correo', async () => {
    // Ana sin envíos, Carla con uno enviado; Bruno no tiene correo
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)
    await screen.findByText('2 de 3 respondieron')
    expect(await emailStats()).toEqual(['Enviados1', 'Fallidos0', 'Sin enviar1'])
  })

  it('conserva los envíos de quienes ya tienen los datos retirados', async () => {
    server.use(
      participantsHandlerWith([
        { ...ANONYMIZED_PARTICIPANT, id: 1, ultimo_envio_correo: { estado: 'enviado' } },
        { ...ANONYMIZED_PARTICIPANT, id: 2, ultimo_envio_correo: { estado: 'fallido' } },
        // Nunca se le envió y ya no tiene correo: no cuenta como pendiente de envío
        { ...ANONYMIZED_PARTICIPANT, id: 3, ultimo_envio_correo: null },
      ]),
    )
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)
    await screen.findByText('3 de 3 respondieron')
    expect(await emailStats()).toEqual(['Enviados1', 'Fallidos1', 'Sin enviar0'])
  })
})

describe('DashboardPage · pases', () => {
  const [ana, bruno, carla] = TEST_PARTICIPANTS
  // Confirmados: 1 + 4 pases; pendiente: 2; no asistirá: 3; cancelado: 5 (no cuenta)
  const participants = [
    { ...ana, pases_asignados: 0, pases_totales: 1, pases_confirmados: 1 },
    {
      ...ana,
      id: 11,
      token: 'tok-11',
      pases_asignados: 3,
      pases_totales: 4,
      pases_confirmados: 1,
    },
    { ...bruno, pases_asignados: 1, pases_totales: 2 },
    carla,
    { ...carla, id: 12, token: 'tok-12', estado: 'cancelado' as const, pases_totales: 5 },
  ]

  it('las tarjetas y la leyenda muestran pases, con los invitados al lado', async () => {
    server.use(participantsHandlerWith(participants))
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    expect(await screen.findByText('3 de 4 respondieron')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(textsOf('Pases totales')).toEqual(['Pases totales104 invitados · 6 pases extra'])
    expect(screen.getByText('2 invitados · 3 pases extra · 50% del total')).toBeInTheDocument()
    expect(screen.getByText('1 invitado sin responder · 1 pase extra')).toBeInTheDocument()

    expect(screen.getByText('Confirmados: 5 pases (50%) · 2 invitados')).toBeInTheDocument()
    expect(screen.getByText('Pendientes: 2 pases (20%) · 1 invitado')).toBeInTheDocument()
    expect(screen.getByText('No asistirán: 3 pases (30%) · 1 invitado')).toBeInTheDocument()
    expect(screen.getByText('No asistirán').parentElement).toHaveTextContent(
      'No asistirán330%1 invitado',
    )
  })

  it('"Confirmados" y "Pendientes" dan el mismo número que los filtros de Participantes', async () => {
    server.use(participantsHandlerWith(participants))
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)
    await screen.findByText('3 de 4 respondieron')

    const { passCounts } = summarizeParticipants(participants)
    for (const [label, passes] of [
      ['Confirmados', passCounts.confirmado],
      ['Pendientes', passCounts.pendiente],
    ] as const) {
      // La tarjeta KPI y la leyenda
      const labels = screen.getAllByText(label)
      expect(labels).toHaveLength(2)
      expect(labels[0].parentElement?.nextElementSibling?.textContent).toBe(String(passes))
      expect(labels[1].nextElementSibling?.firstChild?.textContent).toBe(String(passes))
    }
  })
})

describe('DashboardPage · evento', () => {
  it('nombra el evento por la quinceañera de la configuración', async () => {
    server.use(settingsHandlerWith({ nombre_quinceanera: 'Valentina Ríos' }))
    loginAs('superadmin')
    renderWithProviders(<DashboardPage />)

    expect(
      await screen.findByText(
        'Estado de confirmaciones, envíos y servicios para los XV de Valentina.',
      ),
    ).toBeInTheDocument()
  })

  // "…para el evento." es también el texto mientras carga: se parte de un nombre ya aplicado y se
  // espera la transición, que solo ocurre al aplicarse la respuesta sin nombre.
  it('sin nombre de la quinceañera, habla del evento en genérico', async () => {
    server.use(settingsHandlerWith({ nombre_quinceanera: 'Valentina Ríos' }))
    loginAs('superadmin')
    const { queryClient } = renderWithProviders(<DashboardPage />)
    const withName = 'Estado de confirmaciones, envíos y servicios para los XV de Valentina.'
    expect(await screen.findByText(withName)).toBeInTheDocument()

    server.use(settingsHandlerWith({ nombre_quinceanera: null }))
    await act(() => queryClient.invalidateQueries({ queryKey: settingsKeys.detail(1) }))

    expect(
      await screen.findByText('Estado de confirmaciones, envíos y servicios para el evento.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(withName)).not.toBeInTheDocument()
    expect(screen.queryByText(/Amanda/)).not.toBeInTheDocument()
  })
})
