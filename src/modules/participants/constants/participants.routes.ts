export const PARTICIPANTS_ROUTES = {
  LIST: '/participantes',
  /** Los eliminados, para restaurarlos. */
  DELETED: '/participantes/eliminados',
  /** Lista filtrada a los participantes con datos faltantes (enlace desde Ajustes). */
  INCOMPLETE: '/participantes?incompletos=1',
} as const
