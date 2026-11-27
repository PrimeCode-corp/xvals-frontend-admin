import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'

import { useAuthSessionStore } from '@/modules/auth'

import { server } from './msw/server'

// MSW 3: `onUnhandledFrame` reemplaza a `onUnhandledRequest` y cubre también WebSocket.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  useAuthSessionStore.getState().reset()
  localStorage.clear()
})

afterAll(() => server.close())
