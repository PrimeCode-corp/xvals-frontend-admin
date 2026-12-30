import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'

import { useAssistantWidgetStore } from '@/modules/assistant'
import { useAttendanceFiltersStore } from '@/modules/attendance'
import { useAuthSessionStore } from '@/modules/auth'
import { useChatConversationStore } from '@/modules/chat'
import { useDeliveriesFiltersStore } from '@/modules/deliveries'
import { useEventsLastEventStore } from '@/modules/events'
import { useParticipantsFiltersStore } from '@/modules/participants'

import { resetMockRole } from './msw/handlers'
import { server } from './msw/server'

// jsdom no implementa matchMedia (lo usa el Sidebar para detectar móvil).
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) satisfies MediaQueryList
}

// MSW 3: `onUnhandledFrame` reemplaza a `onUnhandledRequest` y cubre también WebSocket.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  resetMockRole()
  useAuthSessionStore.getState().reset()
  useParticipantsFiltersStore.getState().reset()
  useDeliveriesFiltersStore.getState().reset()
  useChatConversationStore.getState().reset()
  useAssistantWidgetStore.getState().reset()
  useAttendanceFiltersStore.getState().reset()
  useEventsLastEventStore.getState().reset()
  localStorage.clear()
})

afterAll(() => server.close())
