import type { QuinceEvent } from '../types/events.schemas'

/**
 * Le toca actuar a quien mira: el planner con una pendiente o el equipo con una reportada, que el
 * planner también puede resolver desvinculando.
 */
export const needsUnlinkAttention = ({
  permisos,
  solicitud_desvinculacion: request,
}: QuinceEvent): boolean =>
  request !== null &&
  (permisos.rechazar_desvinculacion || (request.estado === 'reportada' && permisos.desvincular))

export const isUnlinkReported = (event: QuinceEvent): boolean =>
  event.solicitud_desvinculacion?.estado === 'reportada'

export const unlinkNames = ({ planner, anfitrion }: QuinceEvent) => ({
  planner: planner?.name ?? 'el planner',
  host: anfitrion?.name ?? 'el anfitrión',
})

/**
 * Desde dónde se mira. Solo cambia la redacción: qué se puede hacer sale de `permisos`. La solicitud
 * la ven el anfitrión, su planner y el equipo; de ellos, solo el anfitrión no puede desvincular y
 * solo el equipo puede asignar planner.
 */
function viewerOf({ permisos }: QuinceEvent): 'host' | 'planner' | 'team' {
  if (!permisos.desvincular) return 'host'
  return permisos.asignar_planner ? 'team' : 'planner'
}

/**
 * Solo en los estados en que la solicitud le impide al planner eliminar, y solo si `permisos` lo
 * confirma: `eliminar` puede faltar por otros motivos.
 */
const deleteBlockedHint = ({ permisos }: QuinceEvent, evenIfRejected = false): string =>
  permisos.eliminar
    ? ''
    : ` Por esta solicitud no puedes eliminar el quinceaños${evenIfRejected ? ', aunque la rechaces' : ''}; si necesitas hacerlo, pídelo a la administración.`

export interface IUnlinkRequestSummary {
  title: string
  hint: string
}

/** Cómo va la solicitud y qué sigue, para quien mira. `null` si no hay. */
export function describeUnlinkRequest(event: QuinceEvent): IUnlinkRequestSummary | null {
  const request = event.solicitud_desvinculacion
  if (!request) return null
  const { planner, host } = unlinkNames(event)
  const viewer = viewerOf(event)
  // Reportada antes: la rechazaron los administradores
  const state =
    request.estado === 'rechazada' && request.reportada_en ? 'rechazada_equipo' : request.estado

  switch (state) {
    case 'pendiente':
      return {
        host: {
          title: `Pediste desvincularte de ${planner}`,
          hint: 'Todavía no hay respuesta: hasta que la acepte, siguen compartiendo el quinceaños. Si no te responde, puedes reportarlo a los administradores.',
        },
        planner: {
          title: `${host} pidió desvincularse de ti`,
          hint: `Si la aceptas, ${host} conserva el quinceaños. También puedes rechazarla con una respuesta.${deleteBlockedHint(event, true)}`,
        },
        team: {
          title: `${host} pidió desvincularse de ${planner}`,
          hint: 'Le toca responder al planner. Si no lo hace, el anfitrión puede reportarla.',
        },
      }[viewer]
    case 'rechazada':
      return {
        host: {
          title: `${planner} rechazó tu solicitud de desvinculación`,
          hint: 'Siguen compartiendo el quinceaños. Puedes reportarlo a los administradores o enviar otra solicitud.',
        },
        planner: {
          title: `Rechazaste la solicitud de desvinculación de ${host}`,
          hint: `Puede reportarla a los administradores o enviarte otra.${deleteBlockedHint(event)}`,
        },
        team: {
          title: `${planner} rechazó la solicitud de desvinculación de ${host}`,
          hint: 'El anfitrión puede reportarla o enviar otra.',
        },
      }[viewer]
    case 'reportada':
      return {
        host: {
          title: 'Los administradores están revisando tu solicitud de desvinculación',
          hint: 'Mientras tanto, siguen compartiendo el quinceaños.',
        },
        planner: {
          title: `${host} reportó su solicitud de desvinculación`,
          hint: `Ahora la deciden los administradores: ya no puedes rechazarla, pero sí aceptarla, y ${host} conserva el quinceaños.${deleteBlockedHint(event)}`,
        },
        team: {
          title: `${host} reportó su solicitud de desvinculación`,
          hint: `Pidió desvincularse de ${planner}. Si la aceptas, ${host} conserva el quinceaños. También puedes rechazarla con una respuesta.`,
        },
      }[viewer]
    case 'rechazada_equipo':
      return {
        host: {
          title: 'Los administradores rechazaron tu solicitud de desvinculación',
          hint: 'Siguen compartiendo el quinceaños. Puedes enviar otra solicitud.',
        },
        planner: {
          title: `Los administradores rechazaron la solicitud de desvinculación de ${host}`,
          hint: 'Siguen compartiendo el quinceaños. Puede enviarte otra.',
        },
        team: {
          title: `Los administradores rechazaron la solicitud de desvinculación de ${host}`,
          hint: 'El anfitrión puede enviar otra.',
        },
      }[viewer]
  }
}
