import { z } from 'zod'

/** Roles del panel, tal como los manda el backend en `user.rol` y en la cuenta. */
export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'administrador',
  CLIENT: 'cliente',
} as const

export const roleSchema = z.enum([ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.CLIENT])

export type Role = z.infer<typeof roleSchema>

export const ROLE_LABELS: Record<Role, string> = {
  superadmin: 'Superadministrador',
  administrador: 'Administrador',
  cliente: 'Cliente',
}
