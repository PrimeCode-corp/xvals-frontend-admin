import { useAuthSessionStore } from '@/modules/auth'
import type { Role } from '@/shared/permissions'

import { accountHandlerWith, createTestSession, TEST_USER } from './msw/handlers'
import { server } from './msw/server'

/**
 * Abre sesión con un rol: el store lo tiene desde el inicio (los permisos no esperan a la cuenta)
 * y `GET /cuenta/` responde con el mismo rol.
 */
export function loginAs(rol: Role = 'superadmin') {
  server.use(accountHandlerWith({ rol }))
  useAuthSessionStore.getState().login(createTestSession({ user: { ...TEST_USER, rol } }))
}
