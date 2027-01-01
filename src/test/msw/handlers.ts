import { http, HttpResponse } from 'msw/http'

import type { AttendanceGuest } from '@/modules/attendance'
import type { LoginRequest, Session, TwoFactorChallenge } from '@/modules/auth'
import type { Delivery } from '@/modules/deliveries'
import type {
  DeletedEvent,
  EventCredential,
  EventPermissions,
  QuinceEvent,
  UnlinkRequest,
} from '@/modules/events'
import type {
  EnrollmentInfo,
  ExportColumn,
  NoticeResult,
  Participant,
  ParticipantResponse,
} from '@/modules/participants'
import type {
  DeletedParticipant,
  NotRestored,
  RestoreResult,
} from '@/modules/participants/types/deleted-participants.schemas'
import type { SeatingTable } from '@/modules/seating'
import type { Account, ActiveSession, ManagedUser } from '@/modules/security'
import type { AppSettings } from '@/modules/settings'
import type { SystemStatus } from '@/modules/system'
import { env } from '@/shared/constants/env'
import type { ApiRole } from '@/shared/permissions'

const apiUrl = (path: string) => `${env.VITE_API_URL}${path}`

// ---------- Auth ----------

export const TEST_USER = {
  id: 'user-1',
  name: 'Ana Pérez',
  email: 'ana@example.com',
  rol: 'superadmin',
} as const

export const TEST_TOKEN = 'test-token'
export const TEST_REFRESH_TOKEN = 'test-refresh-token'

/** Sesión como la devuelven login, refresh y 2fa/verificar. */
export function createTestSession(overrides: Partial<Session> = {}): Session {
  return {
    token: TEST_TOKEN,
    refresh_token: TEST_REFRESH_TOKEN,
    expira_en: 3600,
    refresh_expira_en: 604_800,
    user: { ...TEST_USER },
    ...overrides,
  }
}

/** Login correcto: responde con la sesión (2FA apagado, el caso por defecto del backend). */
export const loginSuccessHandler = http.post(apiUrl('/auth/login'), async ({ request }) => {
  const body = (await request.json()) as LoginRequest
  return HttpResponse.json(createTestSession({ user: { ...TEST_USER, name: body.username } }))
})

/** Usuario sin correo: el backend devuelve `email: ""`. Úsalo con `server.use(...)`. */
export const loginWithoutEmailHandler = http.post(apiUrl('/auth/login'), () =>
  HttpResponse.json(createTestSession({ user: { ...TEST_USER, email: '' } })),
)

/** Credenciales inválidas: 401 con los intentos que quedan. Úsalo con `server.use(...)`. */
export function loginInvalidCredentialsHandler(intentosRestantes = 4) {
  return http.post(apiUrl('/auth/login'), () =>
    HttpResponse.json(
      { error: 'Usuario o contraseña incorrectos.', intentos_restantes: intentosRestantes },
      { status: 401 },
    ),
  )
}

export const loginUnauthorizedHandler = loginInvalidCredentialsHandler()

/** 429 del login (cuenta bloqueada o límite por IP). Úsalo con `server.use(...)`. */
export function loginRateLimitedHandler(
  motivo: 'cuenta_bloqueada' | 'demasiadas_solicitudes',
  reintentarEn: number,
) {
  return http.post(apiUrl('/auth/login'), () =>
    HttpResponse.json(
      {
        detail: 'Throttled',
        error:
          motivo === 'cuenta_bloqueada'
            ? 'La cuenta está bloqueada temporalmente.'
            : 'Demasiadas solicitudes.',
        motivo,
        reintentar_en: reintentarEn,
      },
      { status: 429, headers: { 'Retry-After': String(reintentarEn) } },
    ),
  )
}

export const TEST_CHALLENGE: TwoFactorChallenge = {
  requiere_2fa: true,
  desafio: 'desafio-1',
  canal: 'correo',
  destino: 'an***@example.com',
  expira_en: 300,
  reenviar_en: 30,
}

/** El login pide el código 2FA. Úsalo con `server.use(...)`. */
export function loginTwoFactorHandlerWith(overrides: Partial<TwoFactorChallenge> = {}) {
  return http.post(apiUrl('/auth/login'), () =>
    HttpResponse.json({ ...TEST_CHALLENGE, ...overrides }),
  )
}

export const loginTwoFactorHandler = loginTwoFactorHandlerWith()

export const TEST_2FA_CODE = '123456'

/** Verifica el código: `TEST_2FA_CODE` da la sesión; otro, 400 con intentos restantes. */
export const verifyTwoFactorHandler = http.post(
  apiUrl('/auth/2fa/verificar'),
  async ({ request }) => {
    const { codigo } = (await request.json()) as { desafio: string; codigo: string }
    if (codigo === TEST_2FA_CODE) return HttpResponse.json(createTestSession())
    return HttpResponse.json(
      { error: 'El código no es correcto.', motivo: 'codigo_incorrecto', intentos_restantes: 2 },
      { status: 400 },
    )
  },
)

/** El desafío venció (o se agotaron los intentos). Úsalo con `server.use(...)`. */
export const verifyTwoFactorExpiredHandler = http.post(apiUrl('/auth/2fa/verificar'), () =>
  HttpResponse.json(
    { error: 'El código venció.', motivo: 'desafio_vencido', intentos_restantes: 0 },
    { status: 410 },
  ),
)

/** El código incorrecto agotó los intentos de la cuenta: 429 y desafío anulado. */
export const verifyTwoFactorLockedHandler = http.post(apiUrl('/auth/2fa/verificar'), () =>
  HttpResponse.json(
    {
      error: 'La cuenta está bloqueada temporalmente.',
      motivo: 'cuenta_bloqueada',
      reintentar_en: 600,
    },
    { status: 429, headers: { 'Retry-After': '600' } },
  ),
)

export const resendTwoFactorHandler = http.post(apiUrl('/auth/2fa/reenviar'), () =>
  HttpResponse.json({ expira_en: 300, reenviar_en: 30 }),
)

/** El reenvío no se pudo enviar: el desafío queda anulado. Úsalo con `server.use(...)`. */
export const resendTwoFactorFailedHandler = http.post(apiUrl('/auth/2fa/reenviar'), () =>
  HttpResponse.json(
    { error: 'No pudimos enviar el código.', motivo: 'envio_fallido' },
    { status: 502 },
  ),
)

/** Refresh con rotación: devuelve un par nuevo con el token `${TEST_TOKEN}-renovado`. */
export const refreshHandler = http.post(apiUrl('/auth/refresh'), () =>
  HttpResponse.json(
    createTestSession({
      token: `${TEST_TOKEN}-renovado`,
      refresh_token: `${TEST_REFRESH_TOKEN}-renovado`,
    }),
  ),
)

/** El refresh venció o fue revocado. Úsalo con `server.use(...)`. */
export const refreshExpiredHandler = http.post(apiUrl('/auth/refresh'), () =>
  HttpResponse.json({ error: 'La sesión expiró.' }, { status: 401 }),
)

export const logoutHandler = http.post(
  apiUrl('/auth/logout'),
  () => new HttpResponse(null, { status: 204 }),
)

export const forgotPasswordHandler = http.post(apiUrl('/auth/password/olvide'), () =>
  HttpResponse.json({
    mensaje: 'Si los datos son correctos, te enviamos un enlace para restablecer tu contraseña.',
  }),
)

/** Token de restablecimiento válido para los handlers por defecto; cualquier otro, vencido. */
export const TEST_RESET_TOKEN = 'reset-valido'
/** Enlace de invitación de un usuario nuevo ("lucia"). */
export const TEST_INVITATION_TOKEN = 'invitacion-valida'

const linkExpired = () =>
  HttpResponse.json(
    { error: 'El enlace venció o ya se usó.', motivo: 'enlace_vencido' },
    { status: 410 },
  )

export const validateResetTokenHandler = http.post(
  apiUrl('/auth/password/validar'),
  async ({ request }) => {
    const { token } = (await request.json()) as { token: string }
    if (token === TEST_INVITATION_TOKEN) {
      return HttpResponse.json({ valido: true, tipo: 'invitacion', username: 'lucia' })
    }
    return token === TEST_RESET_TOKEN
      ? HttpResponse.json({ valido: true, tipo: 'recuperacion', username: 'ana' })
      : linkExpired()
  },
)

/** Restablece: la contraseña "corta" responde 400 con errores por campo. */
export const resetPasswordHandler = http.post(
  apiUrl('/auth/password/restablecer'),
  async ({ request }) => {
    const { token, password } = (await request.json()) as { token: string; password: string }
    if (token !== TEST_RESET_TOKEN && token !== TEST_INVITATION_TOKEN) return linkExpired()
    if (password === 'corta') {
      return HttpResponse.json(
        {
          error: 'La contraseña no es válida.',
          errores: { password: ['La contraseña debe tener al menos 8 caracteres.'] },
        },
        { status: 400 },
      )
    }
    return HttpResponse.json({ mensaje: 'Tu contraseña se actualizó.' })
  },
)

// ---------- Cuenta (seguridad) ----------

export const TEST_ACCOUNT: Account = {
  id: '2',
  username: 'ana',
  nombres: 'Ana',
  apellidos: 'Pérez',
  name: 'Ana Pérez',
  email: 'ana@example.com',
  rol: 'superadmin',
  fecha_registro: '2026-01-10T15:00:00Z',
  ultimo_acceso: '2026-12-01T18:30:00Z',
  password_cambiada_en: null,
  email_editable: true,
  dos_pasos: {
    activo: false,
    obligatorio: false,
    disponible: true,
    canal: 'correo',
    destino: 'an***@example.com',
  },
  roles_asignables: ['superadmin', 'administrador', 'planner', 'anfitrion'],
  puede_crear_anfitrion_sin_evento: true,
  puede_restaurar_eventos: true,
  eventos: { puede_crear: true, motivo: null, total: null, limite: null },
}

/** Rol de la sesión simulada: los eventos responden con sus permisos, como el backend. */
let mockRole: ApiRole = TEST_ACCOUNT.rol
export const resetMockRole = () => {
  mockRole = TEST_ACCOUNT.rol
}

/** Lo que la cuenta dice de cada rol. El anfitrión, con su evento ya creado. */
const ACCOUNT_BY_ROLE: Record<ApiRole, Pick<Account, 'roles_asignables' | 'eventos'>> = {
  superadmin: { roles_asignables: TEST_ACCOUNT.roles_asignables, eventos: TEST_ACCOUNT.eventos },
  administrador: {
    roles_asignables: ['planner', 'anfitrion'],
    eventos: TEST_ACCOUNT.eventos,
  },
  planner: {
    roles_asignables: ['anfitrion'],
    eventos: { puede_crear: true, motivo: null, total: 1, limite: 5 },
  },
  anfitrion: {
    roles_asignables: [],
    eventos: { puede_crear: false, motivo: 'anfitrion_con_evento', total: null, limite: null },
  },
  cliente: {
    roles_asignables: [],
    eventos: { puede_crear: false, motivo: 'sin_permiso', total: null, limite: null },
  },
  desconocido: { roles_asignables: [], eventos: { puede_crear: false, motivo: 'sin_permiso' } },
}

/** Contraseña actual correcta para los handlers de `/cuenta/`. */
export const TEST_CURRENT_PASSWORD = 'secreto'

const wrongCurrentPassword = () =>
  HttpResponse.json(
    {
      error: 'Revisa los datos.',
      intentos_restantes: 2,
      errores: { password_actual: ['La contraseña actual no es correcta.'] },
    },
    { status: 400 },
  )

/** Cuenta con cambios. Úsalo con `server.use(...)`. */
export function accountHandlerWith(changes: Partial<Account> = {}) {
  mockRole = changes.rol ?? TEST_ACCOUNT.rol
  return http.get(apiUrl('/cuenta/'), () => HttpResponse.json(withEmailEditable(changes)))
}

/** Como el backend: `email_editable = !dos_pasos.activo`, salvo que el test lo fije. */
function withEmailEditable(changes: Partial<Account>): Account {
  const isAdmin = ['superadmin', 'administrador'].includes(changes.rol ?? TEST_ACCOUNT.rol)
  const account = {
    ...TEST_ACCOUNT,
    ...ACCOUNT_BY_ROLE[changes.rol ?? TEST_ACCOUNT.rol],
    puede_crear_anfitrion_sin_evento: isAdmin,
    puede_restaurar_eventos: isAdmin,
    ...changes,
  }
  return { ...account, email_editable: changes.email_editable ?? !account.dos_pasos.activo }
}

export const accountHandler = accountHandlerWith()

/** Edita la cuenta: cambiar el correo exige la contraseña actual; "usado@example.com" ya existe. */
export const updateAccountHandler = http.patch(apiUrl('/cuenta/'), async ({ request }) => {
  const body = (await request.json()) as Partial<Account> & { password_actual?: string }
  // Primero el correo (vacío o ya usado) y después la contraseña, como el backend.
  if (body.email !== undefined && body.email.toLowerCase() !== TEST_ACCOUNT.email.toLowerCase()) {
    if (body.email === '' || body.email === 'usado@example.com') {
      const message = body.email ? 'Ese correo ya lo usa otro usuario.' : 'Ingresa un correo.'
      return HttpResponse.json(
        { error: 'Revisa los datos.', errores: { email: [message] } },
        { status: 400 },
      )
    }
    if (body.password_actual !== TEST_CURRENT_PASSWORD) return wrongCurrentPassword()
  }
  const { password_actual: _ignored, ...changes } = body
  const account = { ...TEST_ACCOUNT, ...changes }
  return HttpResponse.json({ ...account, name: `${account.nombres} ${account.apellidos}`.trim() })
})

/** Cambia la contraseña: "corta" no cumple las reglas. */
export const changePasswordHandler = http.post(apiUrl('/cuenta/password/'), async ({ request }) => {
  const body = (await request.json()) as { password_actual: string; password_nueva: string }
  if (body.password_actual !== TEST_CURRENT_PASSWORD) return wrongCurrentPassword()
  if (body.password_nueva === 'corta' || body.password_nueva === body.password_actual) {
    return HttpResponse.json(
      {
        error: 'Revisa los datos.',
        errores: { password_nueva: ['La contraseña debe tener al menos 8 caracteres.'] },
      },
      { status: 400 },
    )
  }
  return HttpResponse.json({ mensaje: 'Tu contraseña se actualizó.', sesiones_cerradas: 2 })
})

/** 429 por demasiados intentos con la contraseña actual. Úsalo con `server.use(...)`. */
export function accountRateLimitedHandler(
  method: 'post' | 'patch',
  path: string,
  reintentarEn = 600,
) {
  return http[method](apiUrl(path), () =>
    HttpResponse.json(
      {
        error: 'Demasiadas solicitudes.',
        motivo: 'demasiadas_solicitudes',
        reintentar_en: reintentarEn,
      },
      { status: 429 },
    ),
  )
}

export const requestTwoFactorHandler = http.post(apiUrl('/cuenta/2fa/solicitar/'), () =>
  HttpResponse.json({ destino: 'an***@example.com', expira_en: 300, reenviar_en: 30 }),
)

/** Confirma: `TEST_2FA_CODE` activa; otro código, 400 con intentos restantes. */
export const confirmTwoFactorHandler = http.post(
  apiUrl('/cuenta/2fa/confirmar/'),
  async ({ request }) => {
    const { codigo } = (await request.json()) as { codigo: string }
    if (codigo === TEST_2FA_CODE) {
      return HttpResponse.json(
        withEmailEditable({ dos_pasos: { ...TEST_ACCOUNT.dos_pasos, activo: true } }),
      )
    }
    return HttpResponse.json(
      { error: 'El código no es correcto.', motivo: 'codigo_incorrecto', intentos_restantes: 2 },
      { status: 400 },
    )
  },
)

/** El código venció (o se agotaron los intentos). Úsalo con `server.use(...)`. */
export const confirmTwoFactorExpiredHandler = http.post(apiUrl('/cuenta/2fa/confirmar/'), () =>
  HttpResponse.json(
    { error: 'El código venció.', motivo: 'codigo_vencido', intentos_restantes: 0 },
    { status: 410 },
  ),
)

export const disableTwoFactorHandler = http.post(
  apiUrl('/cuenta/2fa/desactivar/'),
  async ({ request }) => {
    const { password_actual } = (await request.json()) as { password_actual: string }
    if (password_actual !== TEST_CURRENT_PASSWORD) return wrongCurrentPassword()
    return HttpResponse.json(
      withEmailEditable({ dos_pasos: { ...TEST_ACCOUNT.dos_pasos, activo: false } }),
    )
  },
)

export const TEST_ACTIVE_SESSIONS: ActiveSession[] = [
  {
    id: 1,
    actual: true,
    creada: '2026-12-01T18:30:00Z',
    ultima_actividad: '2026-12-02T12:00:00Z',
    expira: '2026-12-08T18:30:00Z',
    ip: '190.12.0.1',
    dispositivo: 'Chrome en Windows',
    user_agent: 'Mozilla/5.0 (Windows NT 10.0)',
  },
  {
    id: 2,
    actual: false,
    creada: '2026-11-28T09:00:00Z',
    ultima_actividad: null,
    expira: '2026-12-05T09:00:00Z',
    ip: null,
    dispositivo: 'Safari en iPhone',
    user_agent: 'Mozilla/5.0 (iPhone)',
  },
]

export const activeSessionsHandler = http.get(apiUrl('/cuenta/sesiones/'), () =>
  HttpResponse.json(TEST_ACTIVE_SESSIONS),
)

export const closeSessionHandler = http.delete(
  apiUrl('/cuenta/sesiones/:id/'),
  () => new HttpResponse(null, { status: 204 }),
)

export const closeOtherSessionsHandler = http.post(apiUrl('/cuenta/sesiones/cerrar-otras/'), () =>
  HttpResponse.json({ cerradas: 1 }),
)

// ---------- Eventos ----------

/** Evento de prueba: sin `permisos`, el mock los calcula por el rol de la sesión. */
export type TestEvent = Omit<QuinceEvent, ComputedEventField> &
  Partial<Pick<QuinceEvent, ComputedEventField>>

type ComputedEventField =
  | 'permisos'
  | 'invitacion_expirada'
  | 'invitacion_web'
  | 'enlace_disponible'
  | 'solicitud_desvinculacion'

/** Pedida por el anfitrión y sin cerrar por los administradores: si se acepta, lo conserva él. */
const isUnlinkAlive = ({ solicitud_desvinculacion: request }: TestEvent): boolean =>
  !!request && !(request.estado === 'rechazada' && request.reportada_en)

/** Las reglas del backend para `evento.permisos`. */
function permissionsFor(event: TestEvent): EventPermissions {
  const admin = mockRole === 'superadmin' || mockRole === 'administrador'
  const manager = admin || mockRole === 'planner'
  const host = mockRole === 'anfitrion'
  const owner = manager || (host && event.planner === null)
  const writer = manager || host
  const shared = event.planner !== null && event.anfitrion !== null
  const request = shared ? event.solicitud_desvinculacion : null
  return {
    editar: owner,
    eliminar: owner && !(mockRole === 'planner' && shared && isUnlinkAlive(event)),
    configurar: owner,
    gestionar_invitados: writer,
    restaurar_invitados: admin,
    gestionar_mesas: writer,
    registrar_asistencia: writer,
    exportar: writer,
    ver_envios: writer || mockRole === 'cliente',
    enviar: manager,
    invitar_manual: writer,
    chat: manager,
    asistente: manager,
    asignar_planner: admin,
    asignar_anfitrion: admin,
    desvincular_anfitrion: manager && event.anfitrion !== null,
    desvincular: manager && shared,
    conservar_planner: manager && shared && !isUnlinkAlive(event),
    crear_anfitrion: manager && event.anfitrion === null,
    solicitar_desvinculacion: host && shared && (!request || request.estado === 'rechazada'),
    reportar_desvinculacion: host && !!request && !request.reportada_en,
    rechazar_desvinculacion:
      (mockRole === 'planner' && request?.estado === 'pendiente') ||
      (admin && request?.estado === 'reportada'),
    gestionar_invitacion_web: admin,
    gestionar_credencial: admin,
  }
}

/** El planner no ve qué reportó el anfitrión; se cierra cuando dejan de compartirlo. */
function requestFor(event: TestEvent): UnlinkRequest | null {
  const request = event.solicitud_desvinculacion
  if (!request || !event.planner || !event.anfitrion) return null
  return mockRole === 'planner' ? { ...request, reporte: null } : request
}

/** Con formato `token` abren salvo que se retire; los demás, solo con la tarjeta publicada. */
const linkAvailable = ({ invitacion_web = 'publicada', formato_enlace }: TestEvent) =>
  formato_enlace === 'token' ? invitacion_web !== 'retirada' : invitacion_web === 'publicada'

/** El evento tal como lo manda el backend al rol de la sesión. */
export const withPermissions = (event: TestEvent): QuinceEvent => ({
  invitacion_expirada: false,
  invitacion_web: 'publicada',
  enlace_disponible: linkAvailable(event),
  permisos: permissionsFor(event),
  ...event,
  solicitud_desvinculacion: requestFor(event),
})

export const TEST_EVENT: TestEvent = {
  id: 1,
  uuid_publico: '7d9f1a52-3c1e-4b7a-9a55-0f6f3f2f8b11',
  referencia: 'KX7M',
  nombre_quinceanera: 'Amanda Claribel',
  fecha: '2026-12-21',
  hora: '20:00:00',
  zona_horaria: 'America/Lima',
  lugar_nombre: 'Salón Los Jardines',
  lugar_direccion: 'Av. Primavera 123',
  lugar_maps_url: '',
  codigo_vestimenta: 'Elegante',
  nombre_completo_quinceanera: '',
  padres: '',
  padrinos: '',
  lugar_referencia: '',
  lugar_referencia_maps_url: '',
  regalo_modo: 'opcional',
  regalo_texto: '',
  yape_titular: '',
  yape_numero: '',
  formato_enlace: 'uuid',
  estado: 'activo',
  planner: null,
  anfitrion: null,
  total_invitados: 3,
  creado_en: '2026-01-10T15:00:00Z',
  actualizado_en: '2026-01-10T15:00:00Z',
}

/** Solicitud de desvinculación recién enviada. */
export const TEST_UNLINK_REQUEST: UnlinkRequest = {
  id: 5,
  estado: 'pendiente',
  motivo: 'Prefiero organizarlo con mi familia.',
  respuesta: '',
  reporte: '',
  respuesta_equipo: '',
  creado_en: '2026-12-28T15:00:00Z',
  respondida_en: null,
  reportada_en: null,
}

/** Otro evento, para los tests con varios. */
export const TEST_EVENT_2: TestEvent = {
  ...TEST_EVENT,
  id: 2,
  referencia: 'B9TR',
  nombre_quinceanera: 'Valentina Ríos',
  fecha: '2027-03-20',
  total_invitados: 0,
}

const eventNotFound = () =>
  HttpResponse.json(
    { error: 'No encontramos ese evento.', motivo: 'evento_no_encontrado' },
    { status: 404 },
  )

const fieldError = (field: string, message: string) =>
  HttpResponse.json(
    { error: 'Revisa los datos.', errores: { [field]: [message] } },
    { status: 400 },
  )

/** Como el backend: el Yape se guarda sin +51, espacios ni guiones, y un titular necesita número. */
function withYape(event: TestEvent, changes: Partial<TestEvent>) {
  if (changes.yape_titular === undefined && changes.yape_numero === undefined) return changes
  const yape = { yape_titular: event.yape_titular, yape_numero: event.yape_numero, ...changes }
  const yape_numero = yape.yape_numero.replace(/[\s-]/g, '').replace(/^\+?51(?=9\d{8}$)/, '')
  if (yape_numero && !/^9\d{8}$/.test(yape_numero)) {
    return fieldError('yape_numero', 'Ingresa un celular de 9 dígitos que empiece en 9.')
  }
  if (yape.yape_titular && !yape_numero) {
    return fieldError('yape_numero', 'Ingresa el número de Yape del titular.')
  }
  return { ...changes, yape_numero }
}

/** API de eventos en memoria con los eventos dados: listar, crear, editar, eliminar y restaurar. */
export function eventHandlersWith(initial: TestEvent[]) {
  let events = [...initial]
  let deleted: DeletedEvent[] = []
  let removed: TestEvent[] = []
  const find = (id: unknown) => events.find((event) => String(event.id) === String(id))

  return [
    http.get(apiUrl('/eventos/'), () => HttpResponse.json(events.map(withPermissions))),
    http.get(apiUrl('/eventos/eliminados/'), () => HttpResponse.json(deleted)),
    http.get(apiUrl('/eventos/:id/'), ({ params }) => {
      const event = find(params.id)
      return event ? HttpResponse.json(withPermissions(event)) : eventNotFound()
    }),
    http.post(apiUrl('/eventos/'), async ({ request }) => {
      const body = withYape(TEST_EVENT, (await request.json()) as Partial<TestEvent>)
      if (body instanceof Response) return body
      const created = { ...TEST_EVENT, ...body, id: 10, total_invitados: 0 }
      events = [created, ...events]
      return HttpResponse.json(withPermissions(created), { status: 201 })
    }),
    http.patch(apiUrl('/eventos/:id/'), async ({ params, request }) => {
      const event = find(params.id)
      if (!event) return eventNotFound()
      const { planner_id, anfitrion_id, ...sent } = (await request.json()) as Partial<
        TestEvent & Record<'planner_id' | 'anfitrion_id', string | null>
      >
      const changes = withYape(event, sent)
      if (changes instanceof Response) return changes
      const person = (id: string | null) => {
        const user = [...TEST_MANAGED_USERS, ...TEST_EVENT_PEOPLE].find((u) => u.id === id)
        return user ? { id: user.id, name: user.name } : null
      }
      const updated = {
        ...event,
        ...changes,
        ...(planner_id !== undefined && { planner: person(planner_id) }),
        ...(anfitrion_id !== undefined && { anfitrion: person(anfitrion_id) }),
      }
      events = events.map((item) => (item.id === updated.id ? updated : item))
      return HttpResponse.json(withPermissions(updated))
    }),
    http.post(apiUrl('/eventos/:id/desvincular/'), async ({ params, request }) => {
      const event = find(params.id)
      if (!event) return eventNotFound()
      const { conserva } = (await request.json()) as { conserva: 'planner' | 'anfitrion' }
      if (conserva === 'planner' && isUnlinkAlive(event)) {
        return HttpResponse.json(
          { error: 'Lo pidió el anfitrión: lo conserva él.', motivo: 'solicitud_del_anfitrion' },
          { status: 409 },
        )
      }
      const updated = { ...event, [conserva === 'planner' ? 'anfitrion' : 'planner']: null }
      // El planner que lo entrega deja de verlo
      const lost = mockRole === 'planner' && conserva === 'anfitrion'
      events = lost
        ? events.filter((item) => item !== event)
        : events.map((item) => (item === event ? updated : item))
      return HttpResponse.json({ conserva, evento: lost ? null : withPermissions(updated) })
    }),
    ...(
      [
        [
          'solicitar',
          ({ motivo }) => ({
            ...TEST_UNLINK_REQUEST,
            motivo,
            creado_en: '2026-12-30T15:00:00Z',
          }),
        ],
        [
          'reportar',
          ({ reporte }, request) => ({
            ...request,
            estado: 'reportada',
            reporte,
            reportada_en: '2026-12-30T17:00:00Z',
          }),
        ],
        [
          'rechazar',
          ({ respuesta }, request) => ({
            ...request,
            [request.estado === 'reportada' ? 'respuesta_equipo' : 'respuesta']: respuesta,
            estado: 'rechazada',
            respondida_en: '2026-12-30T18:00:00Z',
          }),
        ],
      ] as [string, (body: Record<string, string>, request: UnlinkRequest) => UnlinkRequest][]
    ).map(([step, next]) =>
      http.post(apiUrl(`/eventos/:id/${step}-desvinculacion/`), async ({ params, request }) => {
        const event = find(params.id)
        if (!event) return eventNotFound()
        const body = (await request.json()) as Record<string, string>
        const updated = {
          ...event,
          solicitud_desvinculacion: next(
            body,
            event.solicitud_desvinculacion ?? TEST_UNLINK_REQUEST,
          ),
        }
        events = events.map((item) => (item === event ? updated : item))
        return HttpResponse.json(withPermissions(updated))
      }),
    ),
    http.post(apiUrl('/eventos/:id/invitacion-web/'), async ({ params, request }) => {
      const event = find(params.id)
      if (!event) return eventNotFound()
      const { estado } = (await request.json()) as { estado: QuinceEvent['invitacion_web'] }
      const updated = { ...event, invitacion_web: estado }
      events = events.map((item) => (item === event ? updated : item))
      return HttpResponse.json(withPermissions(updated))
    }),
    http.delete(apiUrl('/eventos/:id/'), ({ params }) => {
      const event = find(params.id)
      if (!event) return eventNotFound()
      if (mockRole === 'planner' && event.anfitrion && isUnlinkAlive(event)) {
        return HttpResponse.json(
          { error: 'El anfitrión pidió desvincularse.', motivo: 'solicitud_del_anfitrion' },
          { status: 409 },
        )
      }
      events = events.filter((item) => item !== event)
      removed = [event, ...removed]
      deleted = [
        { ...event, eliminado_en: '2026-12-20T15:00:00Z', eliminado_por: ANA_REF },
        ...deleted,
      ]
      return new HttpResponse(null, { status: 204 })
    }),
    http.post(apiUrl('/eventos/:id/restaurar/'), ({ params }) => {
      const event = removed.find((item) => String(item.id) === params.id)
      if (!event) return eventNotFound()
      removed = removed.filter((item) => item !== event)
      deleted = deleted.filter((item) => item.id !== event.id)
      events = [event, ...events]
      return HttpResponse.json(withPermissions(event))
    }),
  ]
}

// ---------- Invitación web ----------

export const TEST_CREDENTIAL: EventCredential = {
  auth_token: 'auth-de-prueba',
  activa: true,
  creada_en: '2026-12-30T15:00:00Z',
  rotada_en: null,
  ultimo_uso: null,
}

/** Credencial de un evento en memoria: verla, generarla, rotarla y revocarla. */
export function credentialHandlersWith(initial: EventCredential | null) {
  let credential = initial
  let issued = 0
  const conflict = (motivo: string, error: string) =>
    HttpResponse.json({ error, motivo }, { status: 409 })
  const withoutCredential = () =>
    conflict('sin_credencial', 'Este quinceaños no tiene una credencial activa: genera una.')

  return [
    http.get(apiUrl('/eventos/:id/credencial/'), () =>
      HttpResponse.json({ credencial: credential }),
    ),
    http.post(apiUrl('/eventos/:id/credencial/'), () => {
      if (credential?.activa) {
        return conflict('credencial_existente', 'Este quinceaños ya tiene una credencial.')
      }
      issued += 1
      credential = { ...TEST_CREDENTIAL, auth_token: `auth-nuevo-${issued}` }
      return HttpResponse.json(
        { credencial: credential, secret_token: `secret-de-prueba-${issued}` },
        { status: 201 },
      )
    }),
    http.post(apiUrl('/eventos/:id/credencial/rotar/'), () => {
      if (!credential?.activa) return withoutCredential()
      issued += 1
      credential = { ...credential, rotada_en: '2026-12-30T18:00:00Z' }
      return HttpResponse.json({
        credencial: credential,
        secret_token: `secret-de-prueba-${issued}`,
      })
    }),
    http.post(apiUrl('/eventos/:id/credencial/revocar/'), () => {
      if (!credential?.activa) return withoutCredential()
      credential = { ...credential, activa: false }
      return HttpResponse.json({ credencial: credential })
    }),
  ]
}

// ---------- Sistema ----------

// ---------- Usuarios (Seguridad) ----------

const ANA_REF = { id: '1', name: 'Ana Pérez' }

/** Lista como la ve el superadmin "ana": ella misma (sin acciones), un admin y dos clientes. */
export const TEST_MANAGED_USERS: ManagedUser[] = [
  {
    id: '1',
    username: 'ana',
    nombres: 'Ana',
    apellidos: 'Pérez',
    name: 'Ana Pérez',
    email: 'ana@example.com',
    rol: 'superadmin',
    activo: true,
    estado: 'activo',
    fecha_registro: '2026-01-10T15:00:00Z',
    ultimo_acceso: '2026-12-01T12:00:00Z',
    dos_pasos_activo: false,
    creado_por: null,
    es_yo: true,
    puede_editar: false,
    puede_desactivar: false,
    puede_cerrar_sesiones: false,
  },
  {
    id: '2',
    username: 'carlos',
    nombres: 'Carlos',
    apellidos: 'Ruiz',
    name: 'Carlos Ruiz',
    email: 'carlos@example.com',
    rol: 'administrador',
    activo: true,
    estado: 'activo',
    fecha_registro: '2026-02-01T15:00:00Z',
    ultimo_acceso: '2026-11-30T12:00:00Z',
    dos_pasos_activo: true,
    creado_por: ANA_REF,
    es_yo: false,
    puede_editar: true,
    puede_desactivar: true,
    puede_cerrar_sesiones: true,
  },
  {
    id: '3',
    username: 'lucia',
    nombres: 'Lucía',
    apellidos: 'Gómez',
    name: 'Lucía Gómez',
    email: 'lucia@example.com',
    rol: 'cliente',
    activo: true,
    estado: 'invitado',
    fecha_registro: '2026-11-28T15:00:00Z',
    ultimo_acceso: null,
    dos_pasos_activo: false,
    creado_por: ANA_REF,
    es_yo: false,
    puede_editar: true,
    puede_desactivar: true,
    puede_cerrar_sesiones: true,
  },
  {
    id: '4',
    username: 'mario',
    nombres: 'Mario',
    apellidos: 'Vega',
    name: 'Mario Vega',
    email: 'mario@example.com',
    rol: 'cliente',
    activo: false,
    estado: 'desactivado',
    fecha_registro: '2026-03-01T15:00:00Z',
    ultimo_acceso: '2026-06-01T12:00:00Z',
    dos_pasos_activo: false,
    creado_por: ANA_REF,
    es_yo: false,
    puede_editar: true,
    puede_desactivar: true,
    puede_cerrar_sesiones: true,
  },
]

/** Un planner, un anfitrión libre y otro que ya tiene un quinceaños. */
export const TEST_EVENT_PEOPLE: ManagedUser[] = [
  { ...TEST_MANAGED_USERS[1], id: '20', username: 'paula', name: 'Paula Luna', rol: 'planner' },
  { ...TEST_MANAGED_USERS[1], id: '30', username: 'hugo', name: 'Hugo Paz', rol: 'anfitrion' },
  {
    ...TEST_MANAGED_USERS[1],
    id: '31',
    username: 'irma',
    name: 'Irma Solís',
    rol: 'anfitrion',
    evento: { id: 2, nombre_quinceanera: 'Valentina Ríos' },
  },
]

const findManagedUser = (id: unknown) => TEST_MANAGED_USERS.find((u) => u.id === String(id))
const userNotFound = () => HttpResponse.json({ error: 'No encontrado.' }, { status: 404 })

export const usersHandler = http.get(apiUrl('/usuarios/'), () =>
  HttpResponse.json(TEST_MANAGED_USERS),
)

/**
 * Alta: "usado" responde 400 en `username`; "sin-envio@example.com" crea sin poder enviar la
 * invitación (`enviada: false`).
 */
export const createUserHandler = http.post(apiUrl('/usuarios/'), async ({ request }) => {
  const { evento, ...body } = (await request.json()) as Pick<
    ManagedUser,
    'username' | 'nombres' | 'apellidos' | 'email' | 'rol'
  > & { evento?: number }
  if (body.rol === 'cliente') {
    return HttpResponse.json(
      { error: 'No puedes asignar ese rol.', motivo: 'rol_no_permitido' },
      { status: 403 },
    )
  }
  if (body.username.toLowerCase() === 'usado') {
    return HttpResponse.json(
      { error: 'Revisa los datos.', errores: { username: ['Ese usuario ya existe.'] } },
      { status: 400 },
    )
  }
  const enviada = body.email !== 'sin-envio@example.com'
  return HttpResponse.json(
    {
      ...body,
      id: '10',
      name: `${body.nombres} ${body.apellidos}`,
      activo: true,
      estado: 'invitado',
      fecha_registro: '2026-12-01T12:00:00Z',
      ultimo_acceso: null,
      dos_pasos_activo: false,
      creado_por: ANA_REF,
      evento: evento === undefined ? null : { id: evento, nombre_quinceanera: 'Amanda Claribel' },
      es_yo: false,
      puede_editar: true,
      puede_desactivar: true,
      puede_cerrar_sesiones: true,
      invitacion: { enviada, destino: enviada ? 'nu***@example.com' : null },
    },
    { status: 201 },
  )
})

/** Edita: aplica los cambios; `activo` mueve el estado (desactivado / activo). */
export const updateUserHandler = http.patch(
  apiUrl('/usuarios/:id/'),
  async ({ request, params }) => {
    const user = findManagedUser(params.id)
    if (!user) return userNotFound()
    const changes = (await request.json()) as Partial<ManagedUser>
    const next = { ...user, ...changes }
    if (changes.activo === false) next.estado = 'desactivado'
    if (changes.activo === true && user.estado === 'desactivado') next.estado = 'activo'
    next.name = `${next.nombres} ${next.apellidos}`
    return HttpResponse.json(next)
  },
)

/** Reenvía solo a quien está "invitado"; al resto, 409 `ya_activo`. */
export const resendInvitationHandler = http.post(
  apiUrl('/usuarios/:id/reenviar-invitacion/'),
  ({ params }) => {
    const user = findManagedUser(params.id)
    if (!user) return userNotFound()
    if (user.estado !== 'invitado') {
      return HttpResponse.json(
        { error: 'Ese usuario ya creó su contraseña.', motivo: 'ya_activo' },
        { status: 409 },
      )
    }
    return HttpResponse.json({ enviada: true, destino: 'lu***@example.com' })
  },
)

export const closeUserSessionsHandler = http.post(apiUrl('/usuarios/:id/cerrar-sesiones/'), () =>
  HttpResponse.json({ cerradas: 2 }),
)

export const TEST_STATUS: SystemStatus = {
  database: { connected: true, engine: 'postgresql', name: 'xvals' },
  waba: { configured: true, verified: true, template_name: 'invitacion_quince' },
  correo: { configured: true, sandbox: true, sender_email: 'invitaciones@example.com' },
  stats: { total_invitados: 3 },
}

export const statusHandler = http.get(apiUrl('/status/'), () => HttpResponse.json(TEST_STATUS))

/**
 * `GET /status/` con un invitado cancelado: `total_invitados` no lo cuenta (va con
 * `cancelledParticipantsHandler`). Úsalo con `server.use(...)`.
 */
export const cancelledStatusHandler = http.get(apiUrl('/status/'), () =>
  HttpResponse.json({ ...TEST_STATUS, stats: { total_invitados: 2 } }),
)

/** `GET /status/` tal como lo recibe el rol cliente: mismas claves, identificadores en `null`. */
export const clientStatusHandler = http.get(apiUrl('/status/'), () =>
  HttpResponse.json({
    status: 'online',
    project: 'XVals',
    message: 'API operativa',
    timestamp: '2026-12-01T12:00:00Z',
    database: { engine: null, name: null, connected: true, status_message: 'Conectada' },
    waba: { configured: true, verified: true, phone_number_id: null, template_name: null },
    correo: {
      configured: true,
      verified: true,
      sandbox: null,
      sender_email: null,
      source: null,
      missing: [],
    },
    stats: { total_invitados: 3, envios_realizados: 5, envios_fallidos: 1 },
  }),
)

// ---------- Invitados ----------

/** Como lo arma el backend. */
const testInvitationLink = (token: string) => `https://invitaciones.example.com/i/${token}`

export const TEST_PARTICIPANTS: Participant[] = [
  {
    id: 1,
    token: 'tok-ana',
    enlace_invitacion: testInvitationLink('tok-ana'),
    anonimizado: false,
    referencia: '4F2K',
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
    // Confirmó con sus datos en el formulario público: ya está inscrita
    inscripcion_registrada: true,
    puede_inscribir: false,
    // La edad de su respuesta vigente: al editarla se le puede corregir
    edad: 16,
    puede_editar_edad: true,
    // Dos respuestas: la vigente (asistirá) y una anterior (no asistirá)
    respuesta_vigente_id: 7,
    puede_revertir: true,
    total_respuestas: 2,
  },
  {
    id: 2,
    token: 'tok-bruno',
    enlace_invitacion: testInvitationLink('tok-bruno'),
    anonimizado: false,
    referencia: '7HTX',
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
    // Nunca respondió: se le puede inscribir desde el panel
    inscripcion_registrada: false,
    puede_inscribir: true,
  },
  {
    id: 3,
    token: 'tok-carla',
    enlace_invitacion: testInvitationLink('tok-carla'),
    anonimizado: false,
    referencia: '9WPD',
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
    // Dijo que no, sin datos de confirmación: se le puede inscribir
    inscripcion_registrada: false,
    puede_inscribir: true,
    // Una sola respuesta, la vigente: no hay a cuál revertir
    respuesta_vigente_id: 9,
    puede_revertir: false,
    total_respuestas: 1,
  },
]

/**
 * Se le retiraron los datos personales tras la fiesta. `puede_inscribir` va a propósito en `true`:
 * el panel no lo ofrece aunque el backend lo mande.
 */
export const ANONYMIZED_PARTICIPANT: Participant = {
  ...TEST_PARTICIPANTS[2],
  id: 5,
  token: 'tok-anonimo',
  enlace_invitacion: testInvitationLink('tok-anonimo'),
  nombre_completo: 'Invitado anonimizado',
  nombre_visible: 'Invitado anonimizado',
  nombres: 'Invitado anonimizado',
  ap_paterno: '',
  ap_materno: '',
  dni: '',
  telefono: '',
  correo: '',
  notas_internas: '',
  contacto_faltante: [],
  ultimo_envio: null,
  anonimizado: true,
  referencia: '5XCN',
}

export const ANONYMIZED_ERROR = {
  motivo: 'invitado_anonimizado',
  error: 'Los datos de este invitado ya se retiraron y no se pueden volver a cargar.',
}

/**
 * Rechaza inscribir, editar datos personales y cambiar acompañantes de un anonimizado (p. ej. con la
 * lista desactualizada). Úsalo con `server.use(...)`.
 */
export const anonymizedConflictHandlers = [
  http.patch(apiUrl('/invitados/:id/'), () => HttpResponse.json(ANONYMIZED_ERROR, { status: 409 })),
  http.post(apiUrl('/invitados/:id/inscribir/'), () =>
    HttpResponse.json(ANONYMIZED_ERROR, { status: 409 }),
  ),
  http.put(apiUrl('/invitados/:id/acompanantes/'), () =>
    HttpResponse.json(ANONYMIZED_ERROR, { status: 409 }),
  ),
]

export const participantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json(TEST_PARTICIPANTS),
)

/** Un eliminado tal como lo manda el backend. */
export type TestDeletedParticipant = Omit<DeletedParticipant, 'nombre_visible'>

export const TEST_DELETED: TestDeletedParticipant = {
  id: 51,
  nombre_completo: 'Diego Paz',
  correo: 'diego@example.com',
  telefono: '+51911111111',
  tipo_doc: 'DNI',
  documento: '44556677',
  estado: 'confirmado',
  activa: true,
  pases_asignados: 2,
  eliminado_en: '2026-12-29T15:00:00Z',
  eliminado_por: { id: '12', name: 'Paula Luna' },
  eliminado_por_tipo: 'usuario',
  mesa_anterior: 4,
  aviso_cancelacion: 'enviado',
  anonimizado: false,
  referencia: '8DGZ',
}

/** Eliminado al que después se le retiraron los datos personales. */
export const TEST_DELETED_ANONYMIZED: TestDeletedParticipant = {
  ...TEST_DELETED,
  id: 52,
  nombre_completo: 'Invitado anonimizado',
  correo: '',
  telefono: '',
  documento: '',
  pases_asignados: 0,
  mesa_anterior: null,
  aviso_cancelacion: null,
  anonimizado: true,
  referencia: '2QHS',
}

interface IDeletedOptions {
  total?: number
  /** Ids que no entran sin confirmar, y con quién coinciden. */
  duplicates?: Record<number, NotRestored['duplicados']>
  /** Ids que no se restauran por otro motivo. */
  rejected?: Record<number, Pick<NotRestored, 'motivo' | 'error'>>
  /** Envíos sin terminar que incluyen a cada uno. */
  pendingSends?: Record<number, string[]>
  onRestore?: (body: { ids: number[]; confirmar_duplicado?: boolean }) => void
}

/** Eliminados con estado: al restaurarlos salen de esta lista y entran en la de invitados. */
export function deletedParticipantsHandlers(
  initial: TestDeletedParticipant[],
  { total, duplicates = {}, rejected = {}, pendingSends = {}, onRestore }: IDeletedOptions = {},
) {
  let deleted = initial
  let active: object[] = TEST_PARTICIPANTS
  return [
    http.get(apiUrl('/invitados/'), () => HttpResponse.json(active)),
    http.get(apiUrl('/invitados/eliminados/'), () =>
      HttpResponse.json({ total: total ?? deleted.length, invitados: deleted }),
    ),
    http.post(apiUrl('/invitados/restaurar/'), async ({ request }) => {
      const body = (await request.json()) as { ids: number[]; confirmar_duplicado?: boolean }
      onRestore?.(body)
      const result: RestoreResult = { restaurados: [], no_restaurados: [] }
      for (const id of body.ids) {
        const guest = deleted.find((item) => item.id === id)
        const failed = (
          motivo: string,
          error: string,
          duplicados: NotRestored['duplicados'] = [],
        ) =>
          result.no_restaurados.push({
            id,
            nombre_completo: motivo === 'no_encontrado' ? null : (guest?.nombre_completo ?? ''),
            motivo,
            error,
            duplicados,
          })
        if (rejected[id]) failed(rejected[id].motivo, rejected[id].error)
        else if (!guest) failed('no_eliminado', 'Ya está en la lista.')
        else if (duplicates[id] && !body.confirmar_duplicado) {
          failed('posible_duplicado', 'Ya hay un invitado igual.', duplicates[id])
        } else {
          deleted = deleted.filter((item) => item !== guest)
          const { nombre_completo, estado, mesa_anterior, aviso_cancelacion } = guest
          active = [...active, { ...TEST_PARTICIPANTS[0], id, nombre_completo, mesa: null }]
          result.restaurados.push({
            id,
            nombre_completo,
            estado,
            mesa_anterior,
            aviso_cancelacion: aviso_cancelacion === 'pendiente' ? null : aviso_cancelacion,
            envios_pendientes: pendingSends[id] ?? [],
          })
        }
      }
      return HttpResponse.json(result)
    }),
  ]
}

/** Lo que manda el backend para invitar a mano a Ana. */
export const TEST_MANUAL_INVITATION = {
  telefono: '51987654321',
  texto: 'Hola Ana, te invitamos al XV de Amanda.\nConfirma aquí: https://www.xvals.net/i/tok-ana',
  enlace: 'https://www.xvals.net/i/tok-ana',
  url: 'https://wa.me/51987654321?text=Hola%20Ana',
}

export const manualInvitationHandler = http.get(apiUrl('/invitados/:id/invitacion-manual/'), () =>
  HttpResponse.json(TEST_MANUAL_INVITATION),
)

/** Marca la invitación como enviada a mano. `onMark` cuenta las marcas. */
export function markManualInvitationHandlerWith(onMark: () => void = () => {}) {
  return http.post(apiUrl('/invitados/:id/invitacion-manual/'), ({ params }) => {
    onMark()
    const current = TEST_PARTICIPANTS.find((p) => String(p.id) === params.id)
    return HttpResponse.json({
      ...current,
      invitacion_manual: {
        registrada_en: '2026-12-01T15:00:00Z',
        registrada_por: 'Ana Pérez',
        total: 1,
      },
    })
  })
}

/** Ya hay un invitado idéntico: 409 hasta que llega `confirmar_duplicado`. Úsalo con `server.use(...)`. */
export function createDuplicateParticipantHandler(onBody: (body: object) => void = () => {}) {
  return http.post(apiUrl('/invitados/'), async ({ request }) => {
    const body = (await request.json()) as { confirmar_duplicado?: boolean }
    onBody(body)
    if (!body.confirmar_duplicado) {
      return HttpResponse.json(
        {
          error: 'Ya existe un invitado igual.',
          motivo: 'posible_duplicado',
          duplicados: [{ id: 1, nombre: 'Diego Paz' }],
        },
        { status: 409 },
      )
    }
    return HttpResponse.json({ ...TEST_PARTICIPANTS[0], id: 99 }, { status: 201 })
  })
}

/** Lista de invitados a medida. Úsalo con `server.use(...)`. */
export function participantsHandlerWith(participants: Participant[]) {
  return http.get(apiUrl('/invitados/'), () => HttpResponse.json(participants))
}

/**
 * Un pendiente registrado solo con su celular (sin nombre: lo completa al confirmar). El
 * backend no le reporta faltantes mientras no responda; Ana (confirmada) sí tiene uno.
 */
export const NAMELESS_PENDING_PARTICIPANT: Participant = {
  id: 4,
  token: 'tok-sin-nombre',
  enlace_invitacion: testInvitationLink('tok-sin-nombre'),
  anonimizado: false,
  referencia: '3KMR',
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
  inscripcion_registrada: false,
  puede_inscribir: true,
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
    enlace_invitacion: testInvitationLink('tok-new'),
    anonimizado: false,
    referencia: '6RVB',
    nombre_completo: [body.nombres, body.ap_paterno, body.ap_materno].filter(Boolean).join(' '),
    nombre_visible: [body.nombres, body.ap_paterno, body.ap_materno].filter(Boolean).join(' '),
    telefono: body.telefono,
    correo: body.correo,
    pases_asignados: body.pases_asignados ?? 0,
    pases_totales: (body.pases_asignados ?? 0) + 1,
    datos_faltantes: [],
    invitacion_bloqueada: false,
    inscripcion_registrada: false,
    puede_inscribir: true,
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
  canal: 'correo',
  detalles: [
    {
      invitado_id: 2,
      nombre: 'Bruno Díaz',
      canal: 'correo',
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

/** Edición que entrega el cuerpo recibido y responde como el backend. Úsalo con `server.use(...)`. */
export function updateParticipantHandlerWith(onBody: (body: object) => void) {
  return http.patch(apiUrl('/invitados/:id/'), async ({ params, request }) => {
    const current = TEST_PARTICIPANTS.find((p) => String(p.id) === params.id)
    const body = (await request.json()) as object
    onBody(body)
    return HttpResponse.json({ ...current, ...body })
  })
}

/** Corregir la edad a menos de 14 sin tutor: el backend lo rechaza en el campo. Úsalo con `server.use(...)`. */
export const updateParticipantUnderAgeHandler = http.patch(apiUrl('/invitados/:id/'), () =>
  HttpResponse.json(
    { edad: ['No se puede dejar en menos de 14 años: su confirmación no tiene tutor.'] },
    { status: 400 },
  ),
)

/** Edición de Ana, cancelada, que entrega el cuerpo recibido. Úsalo con `server.use(...)`. */
export function updateCancelledParticipantHandler(onBody: (body: object) => void) {
  return http.patch(apiUrl('/invitados/:id/'), async ({ request }) => {
    onBody((await request.json()) as object)
    return HttpResponse.json({ ...TEST_PARTICIPANTS[0], estado: 'cancelado' })
  })
}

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
  action:
    | 'cancelar'
    | 'inscribir'
    | 'limpiar-respuesta'
    | 'reactivar'
    | 'revertir-respuesta'
    | 'respuestas/:rid/restaurar',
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

/** 400 por campo al editar. Úsalo con `server.use(...)`. */
export function updateParticipantFieldErrorsHandler(errors: Record<string, string[]>) {
  return http.patch(apiUrl('/invitados/:id/'), () => HttpResponse.json(errors, { status: 400 }))
}

/** 400: el correo no salió. `error` es el texto crudo del proveedor. Úsalo con `server.use(...)`. */
export function sendEmailFailedHandler(code: string) {
  return http.post(apiUrl('/invitados/:id/enviar-correo/'), () =>
    HttpResponse.json(
      { success: false, error: 'Unauthorized: raw provider text', code },
      { status: 400 },
    ),
  )
}

// ---------- Exportación a Excel ----------

const exportColumn = (
  clave: string,
  etiqueta: string,
  grupo: string,
  preseleccionada = false,
): ExportColumn => ({ clave, etiqueta, titulo: etiqueta.toUpperCase(), grupo, preseleccionada })

/** Lo que puede exportar un administrador: los datos del participante, todos preseleccionados. */
export const TEST_EXPORT_COLUMNS: ExportColumn[] = [
  exportColumn('dni', 'DNI', 'Datos del participante', true),
  exportColumn('nombres', 'Nombres', 'Datos del participante', true),
  exportColumn('ap_paterno', 'Apellido paterno', 'Datos del participante', true),
  exportColumn('ap_materno', 'Apellido materno', 'Datos del participante', true),
  exportColumn('correo', 'Correo', 'Datos del participante', true),
  exportColumn('telefono', 'Celular', 'Datos del participante', true),
  exportColumn('pases_asignados', 'Pases extra', 'Datos del participante', true),
]

/**
 * El superadministrador recibe además las informativas, algunas preseleccionadas. Van en el orden del
 * Excel: las de un mismo grupo no siempre llegan seguidas.
 */
export const TEST_EXPORT_COLUMNS_SUPERADMIN: ExportColumn[] = [
  ...TEST_EXPORT_COLUMNS,
  exportColumn('tipo_documento', 'Tipo de documento', 'Datos del participante'),
  exportColumn('estado', 'Estado', 'Respuesta', true),
  exportColumn('pases_totales', 'Pases totales', 'Respuesta'),
  exportColumn('pases_confirmados', 'Pases confirmados', 'Respuesta'),
  exportColumn('acompanantes', 'Acompañantes', 'Respuesta', true),
  exportColumn('edad', 'Edad', 'Respuesta', true),
  exportColumn('fecha_nacimiento', 'Fecha de nacimiento', 'Datos del participante'),
  exportColumn('alergias', 'Alergias o restricciones', 'Respuesta'),
  exportColumn('mensaje', 'Palabras para la quinceañera', 'Respuesta', true),
  exportColumn('respondido_en', 'Fecha de respuesta', 'Respuesta'),
  exportColumn('verificado_por', 'Respuesta verificada por', 'Respuesta'),
  exportColumn('inscrito_por', 'Inscrito por', 'Respuesta'),
  exportColumn('canal_preferido', 'Canal preferido', 'Respuesta'),
  exportColumn('consentimiento', 'Consentimiento', 'Tutor y consentimiento', true),
  exportColumn('consentimiento_en', 'Fecha del consentimiento', 'Tutor y consentimiento'),
  exportColumn('tutor_nombre', 'Nombre del tutor', 'Tutor y consentimiento', true),
  exportColumn('tutor_parentesco', 'Parentesco del tutor', 'Tutor y consentimiento', true),
  exportColumn('tutor_dni', 'DNI del tutor', 'Tutor y consentimiento', true),
  exportColumn('datos_faltantes', 'Datos faltantes', 'Otros'),
  exportColumn('invitacion_bloqueada', 'Invitación bloqueada', 'Otros'),
  exportColumn('envio_whatsapp', 'Último envío por WhatsApp', 'Envíos'),
  exportColumn('envio_whatsapp_en', 'Fecha del último envío por WhatsApp', 'Envíos'),
  exportColumn('envio_correo', 'Último envío por correo', 'Envíos'),
  exportColumn('envio_correo_en', 'Fecha del último envío por correo', 'Envíos'),
  exportColumn('ingreso_en', 'Ingreso al evento', 'Otros'),
  exportColumn('enlace', 'Enlace de invitación', 'Otros'),
  exportColumn('notas_internas', 'Notas internas', 'Otros'),
  exportColumn('origen', 'Origen del registro', 'Otros'),
  exportColumn('creado_en', 'Fecha de registro', 'Otros'),
]

/** Catálogo de columnas. `columns` se lee en cada petición (para simular que cambió). */
export function exportColumnsHandlerWith(columns: () => ExportColumn[]) {
  return http.get(apiUrl('/invitados/exportar/columnas/'), () =>
    HttpResponse.json({ columnas: columns() }),
  )
}

export const exportColumnsHandler = exportColumnsHandlerWith(() => TEST_EXPORT_COLUMNS)

/** Falla el catálogo. Úsalo con `server.use(...)`. */
export const exportColumnsErrorHandler = http.get(apiUrl('/invitados/exportar/columnas/'), () =>
  HttpResponse.json({ error: 'No se pudo leer la configuración.' }, { status: 500 }),
)

/** Backend anterior, sin la ruta del catálogo. Úsalo con `server.use(...)`. */
export const exportColumnsNotFoundHandler = http.get(apiUrl('/invitados/exportar/columnas/'), () =>
  HttpResponse.html('<h1>Not Found</h1>', { status: 404 }),
)

/** Descarga del Excel. `onExport` recibe los parámetros de la petición. */
export function exportParticipantsHandlerWith(onExport?: (params: URLSearchParams) => void) {
  return http.get(apiUrl('/invitados/exportar/'), ({ request }) => {
    onExport?.(new URL(request.url).searchParams)
    return HttpResponse.arrayBuffer(new ArrayBuffer(8), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    })
  })
}

export const exportParticipantsHandler = exportParticipantsHandlerWith()

export const EXPORT_INVALID_COLUMNS_MESSAGE = 'Estas columnas ya no se pueden exportar: DNI.'

/** Una columna ya no vale (Ajustes cambió con el diálogo abierto). Úsalo con `server.use(...)`. */
export const exportInvalidColumnsHandler = http.get(apiUrl('/invitados/exportar/'), () =>
  HttpResponse.json(
    {
      error: EXPORT_INVALID_COLUMNS_MESSAGE,
      motivo: 'columnas_invalidas',
      errores: { columnas: ['dni'] },
    },
    { status: 400 },
  ),
)

// ---------- Importación desde Excel ----------

interface IImportRetryBody {
  filas: Record<string, unknown>[]
}

const IMPORT_ROW_ERRORS = {
  dni: 'Ingresa el DNI.',
  correo: 'Ingresa un correo electrónico válido.',
}

/**
 * Importación: el Excel trae 2 filas válidas, 1 ya registrada y 1 con errores (`rowErrors`). Al
 * reintentar las filas corregidas (JSON, que recibe `onRetry`) cuentan como importadas las que
 * traen DNI.
 */
export function importParticipantsHandlerWith({
  rowErrors = IMPORT_ROW_ERRORS,
  passes = '',
  onRetry,
}: {
  rowErrors?: Record<string, string>
  /** Pases extra de la fila con errores, como vinieron en el archivo. */
  passes?: string
  onRetry?: (body: IImportRetryBody) => void
} = {}) {
  return http.post(apiUrl('/invitados/importar/'), async ({ request }) => {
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
              pases_asignados: '2',
            },
            motivo: 'Ya hay un participante con este DNI.',
          },
        ],
        // El backend aún manda esta clave (siempre vacía aquí); el panel no la usa
        completados: [],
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
              pases_asignados: passes,
            },
            errores: rowErrors,
          },
        ],
      })
    }
    const body = (await request.json()) as IImportRetryBody
    onRetry?.(body)
    const { filas } = body
    const ok = filas.filter((f) => f.dni)
    return HttpResponse.json({
      total: filas.length,
      importados: ok.length,
      ids_importados: ok.map((_, i) => 20 + i),
      omitidos: [],
      completados: [],
      errores: [],
    })
  })
}

export const importParticipantsHandler = importParticipantsHandlerWith()

/** Eliminación en bloque (borrado lógico): responde cuántos se eliminaron. */
export const deleteParticipantsHandler = http.post(
  apiUrl('/invitados/eliminar/'),
  async ({ request }) => {
    const { ids, avisar } = (await request.json()) as { ids: number[]; avisar?: boolean }
    return HttpResponse.json({
      eliminados: ids.length,
      message: 'Eliminados.',
      aviso: avisar ? NOTICE_SENT : null,
    })
  },
)

// ---------- Inscripción desde el panel ----------

/** Bruno: tiene nombres y apellido paterno, le falta el DNI (obligatorio) y el materno es opcional. */
export const TEST_ENROLLMENT: EnrollmentInfo = {
  invitado: { nombres: 'Bruno', ap_paterno: 'Díaz', ap_materno: null },
  campos: { ap_materno: true, alergias: true, mensaje: true },
  campos_obligatorios: { alergias: false, mensaje: false },
  datos_faltantes_si_asiste: ['dni'],
  datos_opcionales: ['ap_materno'],
  edad_minima: 14,
  inscripcion_registrada: false,
  puede_inscribir: true,
}

/** `GET /invitados/:id/inscripcion/` con lo que se indique sobre `TEST_ENROLLMENT`. */
export function enrollmentHandlerWith(overrides: Partial<EnrollmentInfo> = {}) {
  return http.get(apiUrl('/invitados/:id/inscripcion/'), () =>
    HttpResponse.json({ ...TEST_ENROLLMENT, ...overrides }),
  )
}

export const enrollmentHandler = enrollmentHandlerWith()

interface IEnrollHandlerOptions {
  /** Resultado del envío de la confirmación cuando se pide avisar (`null`: no se intentó). */
  confirmacion?: { canal: string; enviada: boolean; error?: string } | null
  onBody?: (body: object) => void
}

/** Registra la inscripción: el invitado queda confirmado e inscrito. */
export function enrollHandlerWith({
  confirmacion = { canal: 'correo', enviada: true },
  onBody,
}: IEnrollHandlerOptions = {}) {
  return http.post(apiUrl('/invitados/:id/inscribir/'), async ({ params, request }) => {
    const current = TEST_PARTICIPANTS.find((p) => String(p.id) === params.id)
    if (!current) return HttpResponse.json({ detail: 'No encontrado.' }, { status: 404 })
    const body = (await request.json()) as { avisar?: boolean }
    onBody?.(body)
    return HttpResponse.json({
      invitado: {
        ...current,
        estado: 'confirmado',
        pases_confirmados: 1,
        datos_faltantes: [],
        invitacion_bloqueada: false,
        inscripcion_registrada: true,
        puede_inscribir: false,
      },
      confirmacion: body.avisar ? confirmacion : null,
    })
  })
}

export const enrollHandler = enrollHandlerWith()

/** El backend rechaza un campo de la inscripción. Úsalo con `server.use(...)`. */
export const enrollInvalidDniHandler = http.post(apiUrl('/invitados/:id/inscribir/'), () =>
  HttpResponse.json(
    { error: 'Revisa los datos.', errores: { dni: ['Ya hay un participante con este DNI.'] } },
    { status: 400 },
  ),
)

/** Confirmar a mano a alguien sin inscripción: el backend lo rechaza. Úsalo con `server.use(...)`. */
export const updateNotEnrolledHandler = http.patch(apiUrl('/invitados/:id/'), () =>
  HttpResponse.json(
    { motivo: 'sin_inscripcion', error: 'Registra antes su inscripción.' },
    { status: 409 },
  ),
)

/**
 * La lista con Carla ("No asistirá") que antes confirmó con sus datos: ya tiene inscripción, así
 * que se puede confirmar directo, y también registrarle una nueva. Úsalo con `server.use(...)`.
 */
export const enrolledDeclinedParticipantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json([
    ...TEST_PARTICIPANTS.slice(0, 2),
    { ...TEST_PARTICIPANTS[2], inscripcion_registrada: true, puede_inscribir: true },
  ]),
)

/** Historial con una inscripción registrada desde el panel. Úsalo con `server.use(...)`. */
export const panelResponsesHandler = http.get(apiUrl('/invitados/:id/respuestas/'), () =>
  HttpResponse.json([
    {
      id: 12,
      asistencia: 'si',
      edad: 32,
      alergias: '',
      mensaje: '',
      consentimiento: 'on',
      verificado_por: 'panel',
      registrado_por: 'Ana Pérez',
      canal_confirmacion: null,
      confirmacion_enviada: null,
      creado_en: '2026-12-05T15:00:00Z',
      vigente: true,
    },
  ]),
)

// ---------- Avisos al invitado (invitación cancelada, datos actualizados) ----------

/** Un envío que terminó en una sola tanda. */
const FINISHED_BATCH = {
  dudosos: 0,
  lote: 7,
  terminado: true,
  pendientes: 0,
  en_curso: 0,
  retomado: false,
  omitidos_ya_enviados: 0,
  omitidos_dudosos: 0,
}

const NOTICE_SENT: NoticeResult & { canal: string } = {
  ...FINISHED_BATCH,
  total_procesados: 1,
  enviados_exitosos: 1,
  fallidos: 0,
  omitidos_sin_contacto: 0,
  omitidos_sin_invitacion: 0,
  omitidos_cancelados: 0,
  canal: 'correo',
  detalles: [
    { invitado_id: 1, nombre: 'Ana Torres', canal: 'correo', resultado: { success: true } },
  ],
}

/** 12 invitados. Úsalo con `server.use(...)`. */
export const manyParticipantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json([
    TEST_PARTICIPANTS[0],
    ...Array.from({ length: 11 }, (_, i) => ({
      ...TEST_PARTICIPANTS[1],
      id: 100 + i,
      token: `tok-${100 + i}`,
      enlace_invitacion: testInvitationLink(`tok-${100 + i}`),
      nombre_completo: `Invitado ${i + 1}`,
    })),
  ]),
)

/**
 * Elimina a todos en la primera petición y avisa por tandas de `size`; entrega la ruta y el cuerpo de
 * cada petición.
 */
export function deleteWithBatchesHandlers(
  size: number,
  onRequest: (path: string, body: Record<string, unknown> | null) => void,
) {
  let total = 0
  let sent = 0
  const next = () => {
    const count = Math.min(size, total - sent)
    sent += count
    return {
      ...NOTICE_SENT,
      total_procesados: count,
      enviados_exitosos: count,
      terminado: sent === total,
      pendientes: total - sent,
      acumulado: { enviados: sent, fallidos: 0, dudosos: 0 },
      detalles: [],
    }
  }
  return [
    http.post(apiUrl('/invitados/eliminar/'), async ({ request }) => {
      const body = (await request.json()) as { ids: number[] }
      onRequest('eliminar', body)
      total = body.ids.length
      return HttpResponse.json({ eliminados: total, message: 'Eliminados.', aviso: next() })
    }),
    http.post(apiUrl('/envios/lotes/7/continuar/'), () => {
      onRequest('continuar', null)
      return HttpResponse.json(next())
    }),
  ]
}

export const NOTICE_FAILED: typeof NOTICE_SENT = {
  ...NOTICE_SENT,
  enviados_exitosos: 0,
  fallidos: 1,
  detalles: [
    {
      invitado_id: 1,
      nombre: 'Ana Torres',
      canal: 'correo',
      resultado: { success: false, code: 'INVALID_EMAIL' },
    },
  ],
}

/** No se le avisó: nunca recibió la invitación. */
export const NOTICE_SKIPPED: typeof NOTICE_SENT = {
  ...NOTICE_SENT,
  total_procesados: 0,
  enviados_exitosos: 0,
  omitidos_sin_invitacion: 1,
  detalles: [],
}

/** La lista con Ana cancelada (tiene respuestas). Úsalo con `server.use(...)`. */
export const cancelledParticipantsHandler = http.get(apiUrl('/invitados/'), () =>
  HttpResponse.json([
    {
      ...TEST_PARTICIPANTS[0],
      estado: 'cancelado',
      pases_confirmados: 0,
      puede_editar_edad: false,
    },
    ...TEST_PARTICIPANTS.slice(1),
  ]),
)

/** Cancela la invitación con el resultado del aviso que se indique. */
export function cancelInvitationHandlerWith(notice: NoticeResult = NOTICE_SENT) {
  return http.post(apiUrl('/invitados/:id/cancelar/'), async ({ params, request }) => {
    const current = TEST_PARTICIPANTS.find((p) => String(p.id) === params.id)
    if (!current) return HttpResponse.json({ detail: 'No encontrado.' }, { status: 404 })
    const { avisar } = (await request.json()) as { avisar?: boolean }
    return HttpResponse.json({
      invitado: {
        ...current,
        estado: 'cancelado',
        datos_faltantes: [],
        invitacion_bloqueada: false,
        puede_inscribir: false,
      },
      aviso: avisar ? notice : null,
    })
  })
}

export const cancelInvitationHandler = cancelInvitationHandlerWith()

export const reactivateInvitationHandler = http.post(
  apiUrl('/invitados/:id/reactivar/'),
  respondWithParticipant,
)

export const notifyUpdatedDataHandler = http.post(apiUrl('/invitados/avisar-datos/'), () =>
  HttpResponse.json(NOTICE_SENT),
)

/** El aviso no llega a procesarse. Úsalo con `server.use(...)`. */
export const notifyUpdatedDataErrorHandler = http.post(apiUrl('/invitados/avisar-datos/'), () =>
  HttpResponse.json({ detail: 'Servicio no disponible.' }, { status: 503 }),
)

/** Se eliminan, pero no dio tiempo a avisar a ninguno. Úsalo con `server.use(...)`. */
export const deleteParticipantsOutOfTimeHandler = http.post(
  apiUrl('/invitados/eliminar/'),
  async ({ request }) => {
    const { ids } = (await request.json()) as { ids: number[] }
    return HttpResponse.json({
      eliminados: ids.length,
      message: 'Eliminados.',
      aviso: {
        ...NOTICE_SENT,
        total_procesados: ids.length,
        enviados_exitosos: 0,
        fallidos: ids.length,
        detalles: ids.map((id) => ({
          invitado_id: id,
          nombre: TEST_PARTICIPANTS.find((p) => p.id === id)?.nombre_completo ?? '',
          canal: 'whatsapp',
          resultado: {
            success: false,
            error: 'No se alcanzó a enviar el aviso: se agotó el tiempo.',
            code: 'SIN_TIEMPO',
          },
        })),
      },
    })
  },
)

/** Eliminación en la que el aviso falla. Úsalo con `server.use(...)`. */
export const deleteParticipantsNoticeFailedHandler = http.post(apiUrl('/invitados/eliminar/'), () =>
  HttpResponse.json({ eliminados: 1, message: 'Eliminados.', aviso: NOTICE_FAILED }),
)

// ---------- Envíos ----------

export const TEST_DELIVERIES: Delivery[] = [
  {
    id: 10,
    canal: 'whatsapp',
    estado: 'leido',
    invitado_nombre: 'Ana Torres',
    invitado_referencia: '4F2K',
    destino: '+51987654321',
    proveedor_id: 'wamid.abc',
    creado_en: '2026-11-19T12:00:00Z',
  },
  {
    id: 11,
    canal: 'whatsapp',
    estado: 'fallido',
    invitado_nombre: 'Carla Ruiz',
    invitado_referencia: '9WPD',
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
    invitado_referencia: '9WPD',
    destino: 'carla@example.com',
    creado_en: '2026-11-19T12:10:00Z',
  },
]

export const deliveriesHandler = http.get(apiUrl('/envios/'), () =>
  HttpResponse.json(TEST_DELIVERIES),
)

export const massSendEmailHandler = http.post(apiUrl('/invitados/enviar-masivo-correo/'), () =>
  HttpResponse.json({
    total_procesados: 2,
    enviados_exitosos: 1,
    fallidos: 1,
    omitidos_sin_dato: 3,
    omitidos_datos_incompletos: 1,
    detalles: [
      { invitado_id: 2, nombre: 'Bruno Díaz', resultado: { success: true } },
      {
        invitado_id: 3,
        nombre: 'Carla Ruiz',
        resultado: { success: false, error: 'Rejected by provider', code: 'INVALID_EMAIL' },
      },
    ],
  }),
)

/** Ningún envío quedó a medias. */
export const pendingBatchesHandler = http.get(apiUrl('/envios/lotes/'), () => HttpResponse.json([]))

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
  nombre_quinceanera: 'Amanda Claribel',
  fecha_evento: '2026-12-21',
  fecha_limite_respuesta: null,
  zona_horaria: 'America/Lima',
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

/**
 * `PATCH /configuracion/` como el backend: la fecha límite llega sin desfase ("2026-12-20T18:00") y
 * vuelve con el de la zona del evento (Lima, -05:00). `onBody` recibe lo enviado.
 */
export function updateSettingsHandlerWith(onBody?: (body: Record<string, unknown>) => void) {
  return http.patch(apiUrl('/configuracion/'), async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>
    onBody?.(body)
    const settings: Record<string, unknown> = { ...TEST_SETTINGS, ...body }
    if (typeof body.fecha_limite_respuesta === 'string') {
      settings.fecha_limite_respuesta = `${body.fecha_limite_respuesta}:00-05:00`
    }
    return HttpResponse.json(settings)
  })
}

export const updateSettingsHandler = updateSettingsHandlerWith()

/** Rechaza la fecha límite (400 con el error en el campo). Úsalo con `server.use(...)`. */
export const updateSettingsInvalidDeadlineHandler = http.patch(apiUrl('/configuracion/'), () =>
  HttpResponse.json(
    {
      error: 'Revisa los datos enviados.',
      errores: { fecha_limite_respuesta: ['Formato de fecha no válido.'] },
    },
    { status: 400 },
  ),
)

/** Configuración sin DNI. Úsalo con `server.use(...)`. */
export const settingsWithoutDniHandler = settingsHandlerWith({ dni_activo: false })

// ---------- Integrations: WhatsApp Business ----------

export const TEST_WABA_TOKEN = 'EAAtoken-guardado-en-el-backend-1234'

const maskWabaToken = (token: string) => (token ? `${token.slice(0, 6)}...${token.slice(-4)}` : '')

/**
 * `GET` y `POST /waba/config/` como el backend: el token se guarda pero nunca se devuelve (solo
 * `has_token` y el enmascarado), y un POST sin `access_token` conserva el guardado. Úsalo con
 * `server.use(...)`; `initialToken` vacío = panel sin token.
 */
export function wabaConfigHandlers(initialToken = TEST_WABA_TOKEN) {
  let token = initialToken
  let config: Record<string, unknown> = {
    waba_id: '111',
    phone_number_id: '222',
    template_name: 'invitacion_quince',
    language_code: 'es',
    verificado: false,
    ultimo_mensaje_prueba: '',
  }
  const body = () => ({
    ...config,
    has_token: Boolean(token),
    access_token_masked: maskWabaToken(token),
  })

  return [
    http.get(apiUrl('/waba/config/'), () => HttpResponse.json(body())),
    http.post(apiUrl('/waba/config/'), async ({ request }) => {
      const { access_token, ...rest } = (await request.json()) as Record<string, unknown>
      config = { ...config, ...rest }
      if (typeof access_token === 'string' && access_token) token = access_token
      return HttpResponse.json({ message: 'Credenciales guardadas.', config: body() })
    }),
  ]
}

/** Prueba de conexión con Meta: el nombre verificado dice con qué token se probó. */
export const testWabaHandler = http.post(apiUrl('/waba/test/'), async ({ request }) => {
  const { access_token } = (await request.json()) as { access_token?: string }
  return HttpResponse.json({
    success: true,
    data: {
      verified_name: access_token ? 'Probado con el token nuevo' : 'Probado con el token guardado',
      display_phone_number: '+51 999 888 777',
      quality_rating: 'GREEN',
    },
  })
})

// ---------- Mesas ----------

/** Mesa 1 "Familia" (3 asientos): Ana, confirmada, y Carla, que no asistirá. Mesa 2, vacía. */
export const TEST_TABLES: SeatingTable[] = [
  {
    id: 1,
    numero: 1,
    nombre: 'Familia',
    capacidad: 3,
    ocupados: 2,
    disponibles: 1,
    confirmados: 1,
  },
  { id: 2, numero: 2, nombre: '', capacidad: 10, ocupados: 0, disponibles: 10, confirmados: 0 },
]

/** A qué mesa va cada invitado de `TEST_PARTICIPANTS` (Bruno, pendiente, no tiene). */
const TEST_SEATS: Record<number, number> = { 1: 1, 3: 1 }

const tableNotFound = () =>
  HttpResponse.json({ error: 'La mesa no existe.', motivo: 'mesa_no_encontrada' }, { status: 404 })

/**
 * Mesas con estado en memoria, como el backend: `GET/POST /mesas/`, `PATCH/DELETE /mesas/:id/`,
 * `POST /mesas/asignar/` y la lista de invitados con su `mesa`. Cada llamada parte de
 * `TEST_TABLES`. Úsalo con `server.use(...seatingHandlers())`.
 */
export function seatingHandlers({
  tables: initialTables = TEST_TABLES,
  participants = TEST_PARTICIPANTS,
  seats: initialSeats = TEST_SEATS,
}: {
  tables?: SeatingTable[]
  participants?: Participant[]
  seats?: Record<number, number>
} = {}) {
  let tables = initialTables.map((t) => ({
    id: t.id,
    numero: t.numero,
    nombre: t.nombre,
    capacidad: t.capacidad,
  }))
  let seats: Record<number, number> = { ...initialSeats }
  let nextId = Math.max(0, ...tables.map((t) => t.id)) + 1

  const seatedAt = (tableId: number) => participants.filter((p) => seats[p.id] === tableId)
  const withOccupancy = (table: (typeof tables)[number]): SeatingTable => {
    const seated = seatedAt(table.id)
    return {
      ...table,
      ocupados: seated.length,
      disponibles: Math.max(table.capacidad - seated.length, 0),
      confirmados: seated.filter((p) => p.estado === 'confirmado').length,
    }
  }
  const invalid = (errores: Record<string, string[]>) =>
    HttpResponse.json({ error: 'Revisa los datos de la mesa.', errores }, { status: 400 })

  return [
    http.get(apiUrl('/mesas/'), () =>
      HttpResponse.json([...tables].sort((a, b) => a.numero - b.numero).map(withOccupancy)),
    ),
    http.get(apiUrl('/invitados/'), () =>
      HttpResponse.json(
        participants.map((p) => {
          const table = tables.find((t) => t.id === seats[p.id])
          return {
            ...p,
            mesa: table ? { id: table.id, numero: table.numero, nombre: table.nombre } : null,
          }
        }),
      ),
    ),
    http.post(apiUrl('/mesas/'), async ({ request }) => {
      const body = (await request.json()) as Partial<SeatingTable>
      const numero = body.numero ?? Math.max(0, ...tables.map((t) => t.numero)) + 1
      if (tables.some((t) => t.numero === numero)) {
        return invalid({ numero: [`Ya existe la mesa ${numero}.`] })
      }
      const table = {
        id: nextId++,
        numero,
        nombre: body.nombre ?? '',
        capacidad: body.capacidad ?? 10,
      }
      tables = [...tables, table]
      return HttpResponse.json(withOccupancy(table), { status: 201 })
    }),
    http.patch(apiUrl('/mesas/:id/'), async ({ params, request }) => {
      const table = tables.find((t) => t.id === Number(params.id))
      if (!table) return tableNotFound()
      const body = (await request.json()) as Partial<SeatingTable>
      if (
        body.numero !== undefined &&
        tables.some((t) => t.id !== table.id && t.numero === body.numero)
      ) {
        return invalid({ numero: [`Ya existe la mesa ${body.numero}.`] })
      }
      const seated = seatedAt(table.id).length
      if (body.capacidad !== undefined && body.capacidad < seated) {
        return invalid({
          capacidad: [
            `La mesa ya tiene ${seated} invitado(s): quita algunos antes de reducir la capacidad.`,
          ],
        })
      }
      const updated = {
        ...table,
        numero: body.numero ?? table.numero,
        nombre: body.nombre ?? table.nombre,
        capacidad: body.capacidad ?? table.capacidad,
      }
      tables = tables.map((t) => (t.id === table.id ? updated : t))
      return HttpResponse.json(withOccupancy(updated))
    }),
    http.delete(apiUrl('/mesas/:id/'), ({ params }) => {
      const id = Number(params.id)
      if (!tables.some((t) => t.id === id)) return tableNotFound()
      const liberados = seatedAt(id).length
      tables = tables.filter((t) => t.id !== id)
      seats = Object.fromEntries(Object.entries(seats).filter(([, tableId]) => tableId !== id))
      return HttpResponse.json({ liberados })
    }),
    http.post(apiUrl('/mesas/asignar/'), async ({ request }) => {
      const { mesa, invitado_ids: ids } = (await request.json()) as {
        mesa: number | null
        invitado_ids: number[]
      }
      const changing = ids.filter((id) => (seats[id] ?? null) !== mesa)
      const result = {
        mesa,
        asignados: changing.length,
        movidos: mesa === null ? 0 : changing.filter((id) => seats[id] !== undefined).length,
        sin_cambio: ids.length - changing.length,
      }
      if (mesa === null) {
        seats = Object.fromEntries(
          Object.entries(seats).filter(([id]) => !ids.includes(Number(id))),
        )
        return HttpResponse.json(result)
      }
      const table = tables.find((t) => t.id === mesa)
      if (!table) return tableNotFound()
      const { capacidad, ocupados, disponibles } = withOccupancy(table)
      if (changing.length > disponibles) {
        return HttpResponse.json(
          {
            motivo: 'mesa_llena',
            error: `La mesa ${table.numero} no tiene asientos libres.`,
            capacidad,
            ocupados,
            disponibles,
          },
          { status: 409 },
        )
      }
      seats = { ...seats, ...Object.fromEntries(changing.map((id) => [id, mesa])) }
      return HttpResponse.json(result)
    }),
  ]
}

/** Lista de mesas fija (por defecto, vacía: las demás páginas no dependen de ellas). */
export function tablesHandlerWith(tables: SeatingTable[]) {
  return http.get(apiUrl('/mesas/'), () => HttpResponse.json(tables))
}

export const tablesHandler = tablesHandlerWith([])

/** `POST /mesas/asignar/` con la mesa ya llena (otra sesión la ocupó). Úsalo con `server.use(...)`. */
export const assignTableFullHandler = http.post(apiUrl('/mesas/asignar/'), () =>
  HttpResponse.json(
    {
      motivo: 'mesa_llena',
      error: 'La mesa 1 no tiene asientos libres.',
      capacidad: 3,
      ocupados: 3,
      disponibles: 0,
    },
    { status: 409 },
  ),
)

// ---------- Asistencia ----------

/** Fila de `GET /asistencia/` tal como la envía el backend (sin lo que agrega el schema). */
type AttendanceRow = Omit<AttendanceGuest, 'nombre_visible'>

const attendanceRow = (row: Partial<AttendanceRow> & Pick<AttendanceRow, 'id'>): AttendanceRow => ({
  nombre_completo: '',
  telefono: `+5190000000${row.id}`,
  estado: 'confirmado',
  puede_ingresar: true,
  pases_extra: 0,
  mesa: null,
  ingreso_en: null,
  extras_ingresados: 0,
  anonimizado: false,
  referencia: '',
  ...row,
})

/**
 * Ana (2 pases extra, mesa 7) y Bruno (sin pases extra, sin mesa) aún no llegan; Carla ya ingresó
 * con 1 de sus 3 pases extra; Dora no confirmó y la invitación de Elías está cancelada.
 */
export const TEST_ATTENDANCE: AttendanceRow[] = [
  attendanceRow({
    id: 1,
    nombre_completo: 'Ana Torres',
    referencia: '4F2K',
    pases_extra: 2,
    mesa: { id: 70, numero: 7, nombre: 'Familia' },
  }),
  attendanceRow({ id: 2, nombre_completo: 'Bruno Díaz', referencia: '7HTX' }),
  attendanceRow({
    id: 3,
    nombre_completo: 'Carla Ruiz',
    referencia: '9WPD',
    pases_extra: 3,
    mesa: { id: 20, numero: 2, nombre: '' },
    ingreso_en: '2026-12-20T20:14:00-05:00',
    extras_ingresados: 1,
  }),
  attendanceRow({
    id: 4,
    nombre_completo: 'Dora Paz',
    referencia: '6BJW',
    estado: 'pendiente',
    puede_ingresar: false,
    pases_extra: 1,
  }),
  attendanceRow({
    id: 5,
    nombre_completo: 'Elías Luna',
    referencia: '3KMR',
    estado: 'cancelado',
    puede_ingresar: false,
  }),
]

/**
 * Asistencia con estado en memoria, como el backend: `GET /asistencia/` y
 * `POST /invitados/:id/ingreso/`. Cada llamada parte de `TEST_ATTENDANCE`. Úsalo con
 * `server.use(...attendanceHandlers())`.
 */
export function attendanceHandlers(initial: AttendanceRow[] = TEST_ATTENDANCE) {
  let rows = initial.map((row) => ({ ...row }))

  return [
    http.get(apiUrl('/asistencia/'), () => {
      const expected = rows.filter((r) => r.estado === 'confirmado' || r.ingreso_en)
      return HttpResponse.json({
        resumen: {
          invitados: expected.length,
          invitados_ingresados: rows.filter((r) => r.ingreso_en).length,
          personas: expected.reduce((total, r) => total + 1 + r.pases_extra, 0),
          personas_ingresadas: rows.reduce(
            (total, r) => total + (r.ingreso_en ? 1 : 0) + r.extras_ingresados,
            0,
          ),
        },
        invitados: rows,
      })
    }),
    http.post(apiUrl('/invitados/:id/ingreso/'), async ({ params, request }) => {
      const row = rows.find((r) => r.id === Number(params.id))
      if (!row) {
        return HttpResponse.json(
          { error: 'El invitado no existe.', motivo: 'invitado_no_encontrado' },
          { status: 404 },
        )
      }
      const body = (await request.json()) as { ingreso: boolean; extras?: number }
      let updated: AttendanceRow
      if (!body.ingreso) {
        updated = { ...row, ingreso_en: null, extras_ingresados: 0 }
      } else {
        if (!row.puede_ingresar && !row.ingreso_en) {
          return HttpResponse.json(
            {
              motivo: row.estado === 'cancelado' ? 'cancelado' : 'no_confirmado',
              error: 'Este invitado aún no confirmó su asistencia.',
            },
            { status: 409 },
          )
        }
        const extras = body.extras ?? row.extras_ingresados
        if (extras > row.pases_extra) {
          const error = `Este invitado solo tiene ${row.pases_extra} pase(s) extra.`
          return HttpResponse.json({ error, errores: { extras: [error] } }, { status: 400 })
        }
        updated = {
          ...row,
          ingreso_en: row.ingreso_en ?? '2026-12-20T21:05:00-05:00',
          extras_ingresados: extras,
        }
      }
      rows = rows.map((r) => (r.id === row.id ? updated : r))
      return HttpResponse.json(updated)
    }),
  ]
}

/** `POST /invitados/:id/ingreso/` de alguien que dejó de estar confirmado. Úsalo con `server.use(...)`. */
export const entryNotConfirmedHandler = http.post(apiUrl('/invitados/:id/ingreso/'), () =>
  HttpResponse.json(
    {
      motivo: 'no_confirmado',
      error:
        'Este invitado respondió que no asistirá. Inscríbelo desde Participantes para registrar su ingreso.',
    },
    { status: 409 },
  ),
)

/** Handlers por defecto: el camino feliz. Los casos de error se sobrescriben por test. */
export const handlers = [
  ...eventHandlersWith([TEST_EVENT]),
  ...credentialHandlersWith(null),
  tablesHandler,
  loginSuccessHandler,
  verifyTwoFactorHandler,
  resendTwoFactorHandler,
  refreshHandler,
  logoutHandler,
  forgotPasswordHandler,
  validateResetTokenHandler,
  resetPasswordHandler,
  accountHandler,
  updateAccountHandler,
  changePasswordHandler,
  requestTwoFactorHandler,
  confirmTwoFactorHandler,
  disableTwoFactorHandler,
  activeSessionsHandler,
  closeSessionHandler,
  closeOtherSessionsHandler,
  usersHandler,
  createUserHandler,
  updateUserHandler,
  resendInvitationHandler,
  closeUserSessionsHandler,
  statusHandler,
  participantsHandler,
  createParticipantHandler,
  manualInvitationHandler,
  markManualInvitationHandlerWith(),
  updateParticipantHandler,
  exportColumnsHandler,
  exportParticipantsHandler,
  importParticipantsHandler,
  deleteParticipantsHandler,
  deliveriesHandler,
  massSendEmailHandler,
  pendingBatchesHandler,
  assistantHandler,
  settingsHandler,
  updateSettingsHandler,
  requestMissingDataHandler,
  participantResponsesHandler,
  clearResponseHandler,
  revertResponseHandler,
  restoreResponseHandler,
  cancelInvitationHandler,
  reactivateInvitationHandler,
  notifyUpdatedDataHandler,
  enrollmentHandler,
  enrollHandler,
]
