import { z } from 'zod'

/** Roles del panel, tal como los manda el backend en `user.rol` y en la cuenta. */
export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'administrador',
  PLANNER: 'planner',
  HOST: 'anfitrion',
  /** Rol anterior a `planner` y `anfitrion`: sigue válido durante la transición. */
  CLIENT: 'cliente',
} as const

/** Rol que este panel aún no conoce (el backend va por delante): no tiene ningún permiso. */
export const UNKNOWN_ROLE = 'desconocido'

/** Estricto: para lo que el panel envía (formularios). Las respuestas usan `apiRoleSchema`. */
export const roleSchema = z.enum(ROLES)

export type Role = z.infer<typeof roleSchema>

/** Rol de una respuesta de la API: uno conocido o `UNKNOWN_ROLE`. */
export type ApiRole = Role | typeof UNKNOWN_ROLE

/**
 * Para las respuestas de la API: un rol nuevo no tumba el login, la cuenta ni la lista de usuarios,
 * se degrada a `UNKNOWN_ROLE`. Un `rol` ausente sigue siendo inválido.
 */
export const apiRoleSchema = z
  .string()
  .nullable()
  .transform((value): ApiRole => roleSchema.safeParse(value).data ?? UNKNOWN_ROLE)

export const ROLE_LABELS: Record<ApiRole, string> = {
  superadmin: 'Superadministrador',
  administrador: 'Administrador',
  planner: 'Planner',
  anfitrion: 'Anfitrión',
  cliente: 'Cliente',
  desconocido: 'Rol desconocido',
}
