export const AUTH_ROUTES = {
  /** Página de login. Las rutas privadas redirigen aquí si no hay sesión. */
  LOGIN: '/login',
  /** Pedir el enlace para restablecer la contraseña. */
  FORGOT_PASSWORD: '/recuperar',
  /** Enlace que el backend envía por correo para restablecer la contraseña. */
  RESET_PASSWORD: '/restablecer/:token',
  /** Destino por defecto tras iniciar sesión, o si ya hay sesión al entrar a una ruta de invitado. */
  DEFAULT_AFTER_LOGIN: '/',
} as const
