import type { ManagedUser } from '@/modules/security'
import { ROLES } from '@/shared/permissions'

/** Planners a los que se puede asignar un evento. */
export const assignablePlanners = (users: ManagedUser[]): ManagedUser[] =>
  users.filter((user) => user.activo && user.rol === ROLES.PLANNER)

/** Anfitriones libres: cada uno tiene un solo evento. */
export const assignableHosts = (users: ManagedUser[]): ManagedUser[] =>
  users.filter((user) => user.activo && user.rol === ROLES.HOST && !user.evento)
