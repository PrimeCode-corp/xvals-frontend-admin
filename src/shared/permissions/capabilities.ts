import { type ApiRole, ROLES, type Role, UNKNOWN_ROLE } from './roles'

const ALL: readonly Role[] = [
  ROLES.SUPERADMIN,
  ROLES.ADMIN,
  ROLES.PLANNER,
  ROLES.HOST,
  ROLES.CLIENT,
]
const ADMINS: readonly Role[] = [ROLES.SUPERADMIN, ROLES.ADMIN]
const SUPERADMIN_ONLY: readonly Role[] = [ROLES.SUPERADMIN]

/**
 * Permisos que dependen solo del rol: qué roles tienen cada capacidad. Los que dependen del evento
 * (escribir invitados, enviar, ajustes…) los calcula el backend en `evento.permisos`: ver
 * `useEventPermissions` (`@/modules/events`). Lo que se puede hacer con los
 * usuarios y si se puede crear un evento vienen en `/cuenta/` y en cada usuario. Quien autoriza siempre es el backend (403 `sin_permiso`).
 */
export const ROLE_CAPABILITIES = {
  'events.view': ALL,
  'dashboard.view': ALL,
  'participants.view': ALL,
  'seating.view': ALL,
  'attendance.view': ALL,
  /** Detalles del sistema: motor de BD, plantilla de WhatsApp, remitente. */
  'system.details': ADMINS,
  'integrations.manage': SUPERADMIN_ONLY,
  'api-reference.view': SUPERADMIN_ONLY,
  'account.manage': ALL,
  /** Cambiar el rol de un usuario que ya existe. */
  'users.change-role': SUPERADMIN_ONLY,
  /** Ver quién creó cada usuario. */
  'users.view-creator': SUPERADMIN_ONLY,
} as const satisfies Record<string, readonly Role[]>

export type Capability = keyof typeof ROLE_CAPABILITIES

/**
 * `true` si el rol tiene la capacidad. Sin rol (aún cargando) o con uno que el panel no conoce, nada
 * está permitido.
 */
export function roleCan(role: ApiRole | null | undefined, capability: Capability): boolean {
  return role != null && role !== UNKNOWN_ROLE && ROLE_CAPABILITIES[capability].includes(role)
}
