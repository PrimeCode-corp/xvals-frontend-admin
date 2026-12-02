import type { Location } from 'react-router'
import { z } from 'zod'

import { AUTH_ROUTES } from '../constants/auth.routes'

/** Estado que `ProtectedRoute` guarda en la navegación hacia el login. */
export type AuthRedirectState = { from: Location }

// `location.state` es `unknown`: se valida antes de usarlo.
const redirectStateSchema = z.object({
  from: z.object({
    pathname: z.string().startsWith('/'),
    search: z.string().optional(),
    hash: z.string().optional(),
  }),
})

/** Ruta a la que volver tras el login: la de origen, o la ruta por defecto. */
export function getRedirectPath(state: unknown): string {
  const result = redirectStateSchema.safeParse(state)
  if (!result.success || result.data.from.pathname === AUTH_ROUTES.LOGIN) {
    return AUTH_ROUTES.DEFAULT_AFTER_LOGIN
  }

  const { pathname, search = '', hash = '' } = result.data.from
  return `${pathname}${search}${hash}`
}

/**
 * Aviso que otra página deja al volver al login: tras restablecer la contraseña o tras crearla con
 * la invitación.
 */
const noticeStateSchema = z.object({ notice: z.enum(['password-reset', 'invitation-accepted']) })

export type LoginNotice = z.infer<typeof noticeStateSchema>['notice']
export type LoginNoticeState = { notice: LoginNotice }

/** Aviso a mostrar en el login según `location.state`, o `null`. */
export function getLoginNotice(state: unknown): LoginNotice | null {
  const result = noticeStateSchema.safeParse(state)
  return result.success ? result.data.notice : null
}
