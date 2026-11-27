export const AUTH_ROUTES = {
  /** Página de login. Las rutas privadas redirigen aquí si no hay sesión. */
  LOGIN: '/login',
  /** Destino por defecto tras iniciar sesión, o si ya hay sesión al entrar a una ruta de invitado. */
  DEFAULT_AFTER_LOGIN: '/',
} as const
