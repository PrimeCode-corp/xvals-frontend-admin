// Pages
export { EventsPage } from './pages/events'
export { WebInvitationPage } from './pages/web-invitation'

// Components
export { LinksUnavailableNotice } from './components/links-unavailable-notice'
export { UnlinkRequestNotice } from './components/unlink-request'

// Hooks
export { useActiveEvent } from './hooks/useActiveEvent'
export type { IActiveEvent } from './hooks/useActiveEvent'
export { useEventReference } from './hooks/useEventReference'
export { useEventHref } from './hooks/useEventHref'
export { useEventPermissions } from './hooks/useEventPermissions'
export type { IEventPermissions, PanelCapability } from './hooks/useEventPermissions'
export { useEventId } from './hooks/useEventId'
export { useEvent, useEvents } from './hooks/useEvents'
export {
  useGuestLinkBlockedReason,
  useLinksUnavailableReason,
} from './hooks/useLinksUnavailableReason'

// Stores
export { selectLastEventId, selectRemember, useEventsLastEventStore } from './stores/events.store'

// Constants
export { EVENT_ERROR_REASONS } from './constants/events.constants'
export { eventsKeys } from './constants/events.keys'
export { EVENTS_ROUTES } from './constants/events.routes'

// Utils
export { isEventError, isEventNotFound, isLinksUnavailableError } from './utils/event-errors'
export { eventParams } from './utils/event-params'
export { eventIdFromPath, eventPath, eventSection } from './utils/event-path'
export { needsUnlinkAttention } from './utils/unlink-request'

// Schemas y tipos
export type { EventCredential } from './types/web-invitation.schemas'
export { eventSchema } from './types/events.schemas'
export type {
  DeletedEvent,
  EventId,
  EventPermissions,
  EventStatus,
  QuinceEvent,
  UnlinkRequest,
  WebInvitationStatus,
} from './types/events.schemas'
