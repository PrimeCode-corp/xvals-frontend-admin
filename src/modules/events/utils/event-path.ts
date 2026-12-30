import { matchPath } from 'react-router'

import { EVENTS_ROUTES } from '../constants/events.routes'

const matchEvent = (pathname: string) =>
  matchPath({ path: EVENTS_ROUTES.EVENT, end: false }, pathname)

/** Id del evento de una ruta (`/quinceanos/12/mesas` → 12), o `null` si no hay o no es válido. */
export function eventIdFromPath(pathname: string): number | null {
  const raw = matchEvent(pathname)?.params.eventId ?? ''
  if (!/^\d+$/.test(raw)) return null
  const id = Number(raw)
  return id > 0 && Number.isSafeInteger(id) ? id : null
}

/**
 * Sección dentro del evento (`/quinceanos/12/mesas` → `/mesas`, `/quinceanos/12` → `/`), o `null`
 * si la ruta no es de un evento.
 */
export function eventSection(pathname: string): string | null {
  const match = matchEvent(pathname)
  if (!match) return null
  return pathname.slice(match.pathnameBase.length) || '/'
}

/** Ruta de una sección de un evento: `eventPath(12, '/mesas')` → `/quinceanos/12/mesas`. */
export function eventPath(eventId: number, section = '/'): string {
  const base = `${EVENTS_ROUTES.LIST}/${eventId}`
  // `/?x=1` es el resumen con parámetros: sin la barra
  return section === '/' ? base : `${base}${section.replace(/^\/(?=[?#])/, '')}`
}
