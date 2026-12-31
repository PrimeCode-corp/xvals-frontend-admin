import { usePermissions } from '@/modules/security'
import type { Capability } from '@/shared/permissions'

import { EVENT_CAPABILITIES, type EventCapability } from '../constants/event-capabilities'
import { useActiveEvent } from './useActiveEvent'

/** Cualquier capacidad del panel: del rol o del evento activo. */
export type PanelCapability = Capability | EventCapability

const isEventCapability = (capability: PanelCapability): capability is EventCapability =>
  capability in EVENT_CAPABILITIES

export interface IEventPermissions {
  /** Aún no se conoce el rol. */
  isPending: boolean
  can: (capability: PanelCapability) => boolean
}

/**
 * Permisos en el evento activo. Lo que depende del evento lo decide el backend (`evento.permisos`);
 * lo demás, el rol. Sin evento, o mientras carga, lo del evento no está permitido.
 */
export function useEventPermissions(): IEventPermissions {
  const { can, isPending } = usePermissions()
  const { event } = useActiveEvent()

  return {
    isPending,
    can: (capability) =>
      isEventCapability(capability)
        ? [EVENT_CAPABILITIES[capability]].flat().some((name) => event?.permisos[name] ?? false)
        : can(capability),
  }
}
