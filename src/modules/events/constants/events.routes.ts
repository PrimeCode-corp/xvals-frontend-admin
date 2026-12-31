export const EVENTS_ROUTES = {
  /** Lista de quinceaños. */
  LIST: '/quinceanos',
  /** Un quinceaños: de aquí cuelgan todas las secciones que dependen del evento. */
  EVENT: '/quinceanos/:eventId',
  /** Sección de un quinceaños: su tarjeta en el sitio de invitaciones y la credencial que usa. */
  WEB_INVITATION: '/invitacion-web',
} as const
