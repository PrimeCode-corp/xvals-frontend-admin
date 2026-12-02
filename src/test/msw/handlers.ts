import { http, HttpResponse } from 'msw/http'

import type { LoginRequest, LoginResponse } from '@/modules/auth'
import type { Delivery } from '@/modules/deliveries'
import type { Invitation } from '@/modules/invitation'
import type { Participant, ParticipantResponse } from '@/modules/participants'
import type { AppSettings } from '@/modules/settings'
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
    nombre_visible: 'Ana Torres',
    telefono: '+51987654321',
    correo: 'ana@example.com',
    pases_asignados: 1,
    pases_totales: 2,
    pases_confirmados: 2,
    estado: 'confirmado',
    respondido_en: '2026-11-20T18:30:00Z',
    ultimo_envio: { estado: 'leido' },
    ultimo_envio_correo: null,
    datos_faltantes: [],
    invitacion_bloqueada: false,
    // Dos respuestas: la vigente (asistirá) y una anterior (no asistirá)
    respuesta_vigente_id: 7,
    puede_revertir: true,
    total_respuestas: 2,
  },
  {
    id: 2,
    token: 'tok-bruno',
    nombre_completo: 'Bruno Díaz',
    nombre_visible: 'Bruno Díaz',
    nombres: 'Bruno',
    ap_paterno: 'Díaz',
    dni: '',
    telefono: '+51912345678',
    correo: '',
    pases_asignados: 0,
    pases_totales: 1,
    pases_confirmados: 0,
    estado: 'pendiente',
    ultimo_envio: null,
    ultimo_envio_correo: null,
    // Fixture con invitación bloqueada (el panel solo lee estas claves, no las recalcula). El
    // backend real solo marca así a quien ya confirmó con un obligatorio vacío.
    datos_faltantes: ['dni'],
    invitacion_bloqueada: true,
  },
  {
    id: 3,
    token: 'tok-carla',
    nombre_completo: 'Carla Ruiz',
    nombre_visible: 'Carla Ruiz',
    telefono: '',
    correo: 'carla@example.com',
    pases_asignados: 2,
    pases_totales: 3,
    pases_confirmados: 0,
    estado: 'rechazado',
    respondido_en: '2026-11-21T10:00:00Z',
    ultimo_envio: { estado: 'fallido', error_detalle: 'Número inválido' },
    ultimo_envio_correo: { estado: 'enviado' },
    // Sin celular, pero no asistirá: la validación de datos faltantes no le aplica
    datos_faltantes: [],
    invitacion_bloqueada: false,
    // Una sola respuesta, la vigente: no hay a cuál revertir
    respuesta_vigente_id: 9,
    puede_revertir: false,
    total_respuestas: 1,
  },
]

export const participantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json(TEST_PARTICIPANTS),
)

/**
 * Un pendiente registrado solo con su celular (sin nombre: lo completa al confirmar). El
 * backend no le reporta faltantes mientras no responda; Ana (confirmada) sí tiene uno.
 */
export const NAMELESS_PENDING_PARTICIPANT: Participant = {
  id: 4,
  token: 'tok-sin-nombre',
  nombre_completo: '',
  nombre_visible: 'Sin nombre · +51987654000',
  nombres: '',
  telefono: '+51987654000',
  correo: '',
  pases_asignados: 0,
  pases_totales: 1,
  pases_confirmados: 0,
  estado: 'pendiente',
  ultimo_envio: null,
  ultimo_envio_correo: null,
  datos_faltantes: [],
  invitacion_bloqueada: false,
}

export const namelessParticipantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json([
    { ...TEST_PARTICIPANTS[0], datos_faltantes: ['dni'], invitacion_bloqueada: true },
    { ...TEST_PARTICIPANTS[1], datos_faltantes: [], invitacion_bloqueada: false },
    TEST_PARTICIPANTS[2],
    NAMELESS_PENDING_PARTICIPANT,
  ]),
)

export const createParticipantHandler = http.post(apiUrl('/invitados/'), async ({ request }) => {
  const body = (await request.json()) as Partial<Participant>
  const created: Participant = {
    id: 99,
    token: 'tok-new',
    nombre_completo: [body.nombres, body.ap_paterno, body.ap_materno].filter(Boolean).join(' '),
    nombre_visible: [body.nombres, body.ap_paterno, body.ap_materno].filter(Boolean).join(' '),
    telefono: body.telefono,
    correo: body.correo,
    pases_asignados: body.pases_asignados ?? 0,
    pases_totales: (body.pases_asignados ?? 0) + 1,
    datos_faltantes: [],
    invitacion_bloqueada: false,
    estado: 'pendiente',
  }
  return HttpResponse.json(created, { status: 201 })
})

const REQUEST_MISSING_DATA_RESULT = {
  total_procesados: 1,
  enviados_exitosos: 1,
  fallidos: 0,
  omitidos_sin_contacto: 0,
  omitidos_sin_responder: 0,
  omitidos_no_asistiran: 0,
  canal: 'auto',
  detalles: [
    {
      invitado_id: 2,
      nombre: 'Bruno Díaz',
      canal: 'whatsapp',
      faltantes: ['dni'],
      resultado: { success: true },
    },
  ],
}

export const requestMissingDataHandler = http.post(apiUrl('/invitados/pedir-datos/'), () =>
  HttpResponse.json(REQUEST_MISSING_DATA_RESULT),
)

/** La selección incluía a quienes aún no responden. Úsalo con `server.use(...)`. */
export const requestMissingDataWithPendingHandler = http.post(
  apiUrl('/invitados/pedir-datos/'),
  () => HttpResponse.json({ ...REQUEST_MISSING_DATA_RESULT, omitidos_sin_responder: 3 }),
)

/** La selección incluía a quienes no asistirán: el backend los omite. Úsalo con `server.use(...)`. */
export const requestMissingDataWithNotAttendingHandler = http.post(
  apiUrl('/invitados/pedir-datos/'),
  () => HttpResponse.json({ ...REQUEST_MISSING_DATA_RESULT, omitidos_no_asistiran: 2 }),
)

/** Envío individual a un participante con la invitación bloqueada. Úsalo con `server.use(...)`. */
export const sendWhatsAppBlockedHandler = http.post(apiUrl('/invitados/:id/enviar-waba/'), () =>
  HttpResponse.json(
    {
      motivo: 'datos_incompletos',
      error: 'La invitación está bloqueada por datos incompletos.',
      datos_faltantes: ['dni'],
    },
    { status: 409 },
  ),
)

export const updateParticipantHandler = http.patch(
  apiUrl('/invitados/:id/'),
  async ({ params, request }) => {
    const current = TEST_PARTICIPANTS.find((p) => String(p.id) === params.id)
    if (!current) return HttpResponse.json({ detail: 'No encontrado.' }, { status: 404 })
    const body = (await request.json()) as Partial<Participant>
    return HttpResponse.json({
      ...current,
      ...body,
      datos_faltantes: [],
      invitacion_bloqueada: false,
    })
  },
)

// ---------- Historial de respuestas ----------

export const TEST_RESPONSES: Record<number, ParticipantResponse[]> = {
  1: [
    {
      id: 7,
      asistencia: 'si',
      edad: 16,
      alergias: 'Maní',
      mensaje: '¡Felicidades!',
      consentimiento: 'tutor',
      tutor_parentesco: 'Madre',
      tutor_nombre: 'Rosa Torres',
      tutor_dni: '40404040',
      verificado_por: 'whatsapp',
      canal_confirmacion: 'correo',
      confirmacion_enviada: true,
      creado_en: '2026-11-20T18:30:00Z',
      vigente: true,
    },
    {
      id: 6,
      asistencia: 'no',
      edad: 16,
      alergias: '',
      mensaje: 'No podré ir',
      consentimiento: 'on',
      tutor_parentesco: '',
      tutor_nombre: '',
      tutor_dni: '',
      verificado_por: 'correo',
      canal_confirmacion: null,
      confirmacion_enviada: null,
      creado_en: '2026-11-18T09:00:00Z',
      vigente: false,
    },
  ],
}

export const participantResponsesHandler = http.get(
  apiUrl('/invitados/:id/respuestas/'),
  ({ params }) => HttpResponse.json(TEST_RESPONSES[Number(params.id)] ?? []),
)

/** Limpiar, revertir y restaurar responden con el invitado (aquí, el de la lista tal cual). */
const respondWithParticipant = ({ params }: { params: Record<string, unknown> }) => {
  const current = TEST_PARTICIPANTS.find((p) => String(p.id) === params.id)
  return current
    ? HttpResponse.json(current)
    : HttpResponse.json({ detail: 'No encontrado.' }, { status: 404 })
}

export const clearResponseHandler = http.post(
  apiUrl('/invitados/:id/limpiar-respuesta/'),
  respondWithParticipant,
)

export const revertResponseHandler = http.post(
  apiUrl('/invitados/:id/revertir-respuesta/'),
  respondWithParticipant,
)

export const restoreResponseHandler = http.post(
  apiUrl('/invitados/:id/respuestas/:rid/restaurar/'),
  respondWithParticipant,
)

/** 409 del backend con su motivo y el texto para el usuario. Úsalo con `server.use(...)`. */
export function responseConflictHandler(
  action: 'limpiar-respuesta' | 'revertir-respuesta' | 'respuestas/:rid/restaurar',
  motivo: string,
  error: string,
) {
  return http.post(apiUrl(`/invitados/:id/${action}/`), () =>
    HttpResponse.json({ motivo, error }, { status: 409 }),
  )
}

/** Error de validación de DRF por campo. Úsalo con `server.use(...)`. */
export const createParticipantInvalidPhoneHandler = http.post(apiUrl('/invitados/'), () =>
  HttpResponse.json({ telefono: ['Número de celular no válido.'] }, { status: 400 }),
)

/**
 * Importación: el Excel trae 2 filas válidas, 1 ya registrada y 1 con errores. Al reintentar
 * las filas corregidas (JSON) se importan si traen DNI, si no vuelven con error.
 */
export const importParticipantsHandler = http.post(
  apiUrl('/invitados/importar/'),
  async ({ request }) => {
    if (request.headers.get('content-type')?.includes('multipart/form-data')) {
      return HttpResponse.json({
        total: 4,
        importados: 2,
        ids_importados: [10, 11],
        omitidos: [
          {
            fila: 4,
            datos: {
              dni: '11111111',
              nombres: 'Ana',
              ap_paterno: 'Torres',
              ap_materno: '',
              correo: 'ana@correo.com',
              telefono: '+51911111111',
            },
            motivo: 'Ya hay un participante con este DNI.',
          },
        ],
        errores: [
          {
            fila: 5,
            datos: {
              dni: '',
              nombres: 'Elsa',
              ap_paterno: 'Vera',
              ap_materno: '',
              correo: 'elsa@correo',
              telefono: '987654321',
            },
            errores: {
              dni: 'Ingresa el DNI.',
              correo: 'Introduzca una dirección de correo electrónico válida.',
            },
          },
        ],
      })
    }
    const { filas } = (await request.json()) as { filas: { fila: number; dni: string }[] }
    const ok = filas.filter((f) => f.dni)
    return HttpResponse.json({
      total: filas.length,
      importados: ok.length,
      ids_importados: ok.map((_, i) => 20 + i),
      omitidos: [],
      errores: [],
    })
  },
)

/** Eliminación en bloque (borrado lógico): responde cuántos se eliminaron. */
export const deleteParticipantsHandler = http.post(
  apiUrl('/invitados/eliminar/'),
  async ({ request }) => {
    const { ids } = (await request.json()) as { ids: number[] }
    return HttpResponse.json({ eliminados: ids.length })
  },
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
    omitidos_sin_dato: 3,
    omitidos_datos_incompletos: 1,
    detalles: [
      { invitado_id: 2, nombre: 'Bruno Díaz', resultado: { success: true } },
      { invitado_id: 3, nombre: 'Carla Ruiz', resultado: { success: false, error: 'Sin número' } },
    ],
  }),
)

// ---------- Invitación pública ----------

export const TEST_INVITATION: Invitation = {
  nombre_completo: 'Ana Torres',
  pases_asignados: 1,
  pases_totales: 2,
  pases_confirmados: 0,
  estado: 'pendiente',
  solicitar_dni: true,
  preguntas: {
    alergias: { active: true, required: false },
    mensaje: { active: true, required: false },
  },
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

// ---------- Configuración ----------

/** Valores por defecto del backend: todo activo y obligatorio, salvo el apellido materno. */
export const TEST_SETTINGS: AppSettings = {
  dni_activo: true,
  dni_obligatorio: true,
  ap_materno_activo: true,
  ap_materno_obligatorio: false,
  alergias_activo: true,
  alergias_obligatorio: false,
  mensaje_activo: true,
  mensaje_obligatorio: false,
  actualizado_en: '2026-11-30T12:00:00Z',
}

/** Configuración con cambios. Úsalo con `server.use(...)`. */
export function settingsHandlerWith(changes: Partial<AppSettings> & Record<string, unknown>) {
  return http.get(apiUrl('/configuracion/'), () =>
    HttpResponse.json({ ...TEST_SETTINGS, ...changes }),
  )
}

export const settingsHandler = http.get(apiUrl('/configuracion/'), () =>
  HttpResponse.json(TEST_SETTINGS),
)

export const updateSettingsHandler = http.patch(apiUrl('/configuracion/'), async ({ request }) => {
  const settings = { ...TEST_SETTINGS, ...((await request.json()) as Partial<AppSettings>) }
  return HttpResponse.json(settings)
})

/** Configuración sin DNI. Úsalo con `server.use(...)`. */
export const settingsWithoutDniHandler = settingsHandlerWith({ dni_activo: false })

/** Handlers por defecto: el camino feliz. Los casos de error se sobrescriben por test. */
export const handlers = [
  loginSuccessHandler,
  statusHandler,
  participantsHandler,
  createParticipantHandler,
  updateParticipantHandler,
  importParticipantsHandler,
  deleteParticipantsHandler,
  deliveriesHandler,
  massSendWhatsAppHandler,
  invitationHandler,
  respondInvitationHandler,
  assistantHandler,
  settingsHandler,
  updateSettingsHandler,
  requestMissingDataHandler,
  participantResponsesHandler,
  clearResponseHandler,
  revertResponseHandler,
  restoreResponseHandler,
]
