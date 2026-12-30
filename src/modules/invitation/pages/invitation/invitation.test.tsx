import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'

import { env } from '@/shared/constants/env'
import { TEST_INVITATION } from '@/test/msw/handlers'
import { server } from '@/test/msw/server'
import { renderWithProviders } from '@/test/render'

import { InvitationPage } from './invitation'

function renderInvitation(token: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/i/:token" element={<InvitationPage />} />
    </Routes>,
    { initialEntries: [`/i/${token}`] },
  )
}

describe('InvitationPage', () => {
  it('con un enlace inválido muestra el aviso de invitación no encontrada', async () => {
    renderInvitation('no-existe')

    expect(await screen.findByText('Invitación no encontrada')).toBeInTheDocument()
  })

  it('sin sesión (401), pide iniciar sesión', async () => {
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/token/:token/`, () =>
        HttpResponse.json(
          { detail: 'Las credenciales de autenticación no se proveyeron.' },
          { status: 401 },
        ),
      ),
    )
    renderInvitation('tok-ana')

    expect(await screen.findByText('Inicia sesión para ver esta vista previa')).toBeInTheDocument()
    expect(screen.queryByText('Invitación no encontrada')).not.toBeInTheDocument()
  })

  it('si el evento ya pasó, explica que la invitación expiró', async () => {
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/token/:token/`, () =>
        HttpResponse.json(
          { error: 'La invitación venció.', motivo: 'invitacion_expirada' },
          { status: 410 },
        ),
      ),
    )
    renderInvitation('tok-ana')

    expect(await screen.findByText('Esta invitación ya expiró')).toBeInTheDocument()
    expect(screen.queryByText('Invitación no encontrada')).not.toBeInTheDocument()
  })

  it.each([null, '', 'la quinceañera'])(
    'sin el nombre de la quinceañera (%j), usa un texto neutro',
    async (nombre) => {
      server.use(
        http.get(`${env.VITE_API_URL}/invitados/token/:token/`, () =>
          HttpResponse.json({
            ...TEST_INVITATION,
            evento: { ...TEST_INVITATION.evento, nombre_quinceanera: nombre },
          }),
        ),
      )
      renderInvitation('tok-ana')

      expect(
        await screen.findByRole('heading', { level: 1, name: 'La quinceañera' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('img', { name: 'XV de la quinceañera' })).toBeInTheDocument()
    },
  )

  it('pide el DNI de los acompañantes solo si el panel lo solicita', async () => {
    renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })
    expect(screen.getByLabelText('DNI')).toBeInTheDocument()
  })

  it('sin solicitar DNI, no lo pide a los acompañantes', async () => {
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/token/:token/`, () =>
        HttpResponse.json({ ...TEST_INVITATION, solicitar_dni: false }),
      ),
    )
    renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })
    expect(screen.getByText(/Acompañante 1/)).toBeInTheDocument()
    expect(screen.queryByLabelText('DNI')).not.toBeInTheDocument()
  })

  it('respeta las preguntas de Ajustes: alergias inactiva y mensaje obligatorio', async () => {
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/token/:token/`, () =>
        HttpResponse.json({
          ...TEST_INVITATION,
          configuracion: { alergias_activo: false, mensaje_obligatorio: true },
        }),
      ),
    )
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    // Alergias no se pregunta; el mensaje lleva asterisco y se exige al confirmar
    expect(screen.queryByLabelText(/Alergias, restricciones/)).not.toBeInTheDocument()
    expect(
      screen.getByLabelText('Mensaje o buenos deseos para la quinceañera *'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar asistencia' }))
    expect(
      await screen.findByText('Escribe unas palabras para la quinceañera.'),
    ).toBeInTheDocument()
  })

  it('con DNI inactivo y alergias obligatoria: sin DNI de acompañantes y exige alergias', async () => {
    server.use(
      http.get(`${env.VITE_API_URL}/invitados/token/:token/`, () =>
        HttpResponse.json({
          ...TEST_INVITATION,
          configuracion: { dni_activo: false, alergias_obligatorio: true },
        }),
      ),
    )
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    expect(screen.getByText(/Acompañante 1/)).toBeInTheDocument()
    expect(screen.queryByLabelText('DNI')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Alergias, restricciones.*\*/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Confirmar asistencia' }))
    expect(await screen.findByText(/Cuéntanos si tienes alergias/)).toBeInTheDocument()
  })

  it('confirmar sin completar los datos muestra los errores', async () => {
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    await user.click(screen.getByRole('button', { name: 'Confirmar asistencia' }))

    expect(await screen.findByText('Ingresa tu fecha de nacimiento.')).toBeInTheDocument()
    expect(
      screen.getByText('Debes aceptar el tratamiento de datos para confirmar.'),
    ).toBeInTheDocument()
  })

  it('confirma la asistencia con los datos completos', async () => {
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    // El titular ya no escribe su DNI (lo registra el anfitrión)
    expect(screen.queryByLabelText('DNI *')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Fecha de nacimiento *'), '2000-05-10')
    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Confirmar asistencia' }))

    expect(
      await screen.findByText(
        '¡Tu asistencia ha sido confirmada con éxito! Te esperamos con mucha alegría.',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Confirmado').length).toBeGreaterThan(0)
  })

  it('"No podré asistir" responde sin pedir los datos', async () => {
    const { user } = renderInvitation('tok-ana')
    await screen.findByRole('heading', { name: '¡Hola, Ana Torres!' })

    await user.click(screen.getByRole('button', { name: 'No podré asistir' }))

    expect(
      await screen.findByText(
        'Hemos registrado que no podrás asistir. ¡Muchas gracias por avisarnos!',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText('Ingresa tu fecha de nacimiento.')).not.toBeInTheDocument()
  })
})
