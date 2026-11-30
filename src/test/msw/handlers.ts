import { http, HttpResponse } from 'msw/http'

import type { LoginRequest, LoginResponse } from '@/modules/auth'
import type { Delivery } from '@/modules/deliveries'
import type { Invitation } from '@/modules/invitation'
import type { Participant } from '@/modules/participants'
import type { SystemStatus } from '@/modules/system'
import { env } from '@/shared/constants/env'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`

// ---------- Auth ----------

export const TEST_USER = {
  id: 'user-1',
  name: 'Ana Pérez',
  email: 'ana@example.com',
} as const

export const TEST_TOKEN = 'test-token'

/** Login correcto: responde con token y usuario. */
export const loginSuccessHandler = http.post(apiUrl('/auth/login'), async ({ request }) => {
  const body = (await request.json()) as LoginRequest
  const response: LoginResponse = { token: TEST_TOKEN, user: { ...TEST_USER, name: body.username } }
  return HttpResponse.json(response)
})

/** Credenciales inválidas: 401 con mensaje del backend. Úsalo con `server.use(...)`. */
export const loginUnauthorizedHandler = http.post(apiUrl('/auth/login'), () =>
  HttpResponse.json({ message: 'Credenciales inválidas' }, { status: 401 }),
)

// ---------- Sistema ----------

export const TEST_STATUS: SystemStatus = {
  database: { connected: true, engine: 'postgresql', name: 'xvals' },
  waba: { configured: true, verified: true, template_name: 'invitacion_quince' },
  correo: { configured: true, sandbox: true, sender_email: 'invitaciones@example.com' },
  stats: { total_invitados: 3 },
}

export const statusHandler = http.get(apiUrl('/status/'), () => HttpResponse.json(TEST_STATUS))

// ---------- Invitados ----------

export const TEST_PARTICIPANTS: Participant[] = [
  {
    id: 1,
    token: 'tok-ana',
    nombre_completo: 'Ana Torres',
    telefono: '+51987654321',
    correo: 'ana@example.com',
    pases_asignados: 2,
    pases_confirmados: 2,
    estado: 'confirmado',
    respondido_en: '2026-11-20T18:30:00Z',
    ultimo_envio: { estado: 'leido' },
    ultimo_envio_correo: null,
  },
  {
    id: 2,
    token: 'tok-bruno',
    nombre_completo: 'Bruno Díaz',
    telefono: '+51912345678',
    correo: '',
    pases_asignados: 1,
    pases_confirmados: 0,
    estado: 'pendiente',
    ultimo_envio: null,
    ultimo_envio_correo: null,
  },
  {
    id: 3,
    token: 'tok-carla',
    nombre_completo: 'Carla Ruiz',
    telefono: '',
    correo: 'carla@example.com',
    pases_asignados: 3,
    pases_confirmados: 0,
    estado: 'rechazado',
    respondido_en: '2026-11-21T10:00:00Z',
    ultimo_envio: { estado: 'fallido', error_detalle: 'Número inválido' },
    ultimo_envio_correo: { estado: 'enviado' },
  },
]

export const participantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json(TEST_PARTICIPANTS),
)

export const createParticipantHandler = http.post(apiUrl('/invitados/'), async ({ request }) => {
  const body = (await request.json()) as Partial<Participant>
  const created: Participant = {
    id: 99,
    token: 'tok-new',
    nombre_completo: [body.nombres, body.ap_paterno, body.ap_materno].filter(Boolean).join(' '),
    telefono: body.telefono,
    correo: body.correo,
    pases_asignados: body.pases_asignados ?? 1,
    estado: 'pendiente',
  }
  return HttpResponse.json(created, { status: 201 })
})

/** Error de validación de DRF por campo. Úsalo con `server.use(...)`. */
export const createParticipantInvalidPhoneHandler = http.post(apiUrl('/invitados/'), () =>
  HttpResponse.json({ telefono: ['Número de celular no válido.'] }, { status: 400 }),
)

// ---------- Envíos ----------

export const TEST_DELIVERIES: Delivery[] = [
  {
    id: 10,
    canal: 'whatsapp',
    estado: 'leido',
    invitado_nombre: 'Ana Torres',
    destino: '+51987654321',
    proveedor_id: 'wamid.abc',
    creado_en: '2026-11-19T12:00:00Z',
  },
  {
    id: 11,
    canal: 'whatsapp',
    estado: 'fallido',
    invitado_nombre: 'Carla Ruiz',
    destino: '+51000000000',
    creado_en: '2026-11-19T12:05:00Z',
    error_codigo: 131026,
    error_detalle: 'Número inválido',
  },
  {
    id: 12,
    canal: 'correo',
    estado: 'enviado',
    invitado_nombre: 'Carla Ruiz',
    destino: 'carla@example.com',
    creado_en: '2026-11-19T12:10:00Z',
  },
]

export const deliveriesHandler = http.get(apiUrl('/envios/'), () =>
  HttpResponse.json(TEST_DELIVERIES),
)

export const massSendWhatsAppHandler = http.post(apiUrl('/invitados/enviar-masivo-waba/'), () =>
  HttpResponse.json({
    total_procesados: 2,
    enviados_exitosos: 1,
    fallidos: 1,
    detalles: [
      { invitado_id: 2, nombre: 'Bruno Díaz', resultado: { success: true } },
      { invitado_id: 3, nombre: 'Carla Ruiz', resultado: { success: false, error: 'Sin número' } },
    ],
  }),
)

// ---------- Invitación pública ----------

export const TEST_INVITATION: Invitation = {
  nombre_completo: 'Ana Torres',
  pases_asignados: 2,
  pases_confirmados: 0,
  estado: 'pendiente',
  evento: {
    nombre_quinceanera: 'Amanda',
    fecha: '2026-12-21',
    hora: '20:00:00',
    lugar_nombre: 'Salón Imperial',
  },
}

export const invitationHandler = http.get(apiUrl('/invitados/token/:token/'), ({ params }) =>
  params.token === 'tok-ana'
    ? HttpResponse.json(TEST_INVITATION)
    : HttpResponse.json({ error: 'No encontrado' }, { status: 404 }),
)

export const respondInvitationHandler = http.post(
  apiUrl('/invitados/token/:token/'),
  async ({ request }) => {
    const body = (await request.json()) as { estado: string; pases_confirmados?: number }
    return HttpResponse.json({
      success: true,
      estado: body.estado,
      pases_confirmados: body.pases_confirmados ?? 0,
      respondido_en: '2026-11-27T12:00:00Z',
    })
  },
)

// ---------- Asistente ----------

export const assistantHandler = http.post(apiUrl('/chat/'), async ({ request }) => {
  const { message } = (await request.json()) as { message: string }
  return HttpResponse.json({
    reply: `Recibí: **${message}**. Hay \`3\` invitados.`,
    suggestions: ['Ver confirmados'],
  })
})

/** El backend no responde: el asistente lo avisa dentro del chat. Úsalo con `server.use(...)`. */
export const assistantErrorHandler = http.post(apiUrl('/chat/'), () => HttpResponse.error())

/** Handlers por defecto: el camino feliz. Los casos de error se sobrescriben por test. */
export const handlers = [
  loginSuccessHandler,
  statusHandler,
  participantsHandler,
  createParticipantHandler,
  deliveriesHandler,
  massSendWhatsAppHandler,
  invitationHandler,
  respondInvitationHandler,
  assistantHandler,
]
