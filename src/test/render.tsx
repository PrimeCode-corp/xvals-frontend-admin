import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter, type MemoryRouterProps } from 'react-router'

import { eventsKeys } from '@/modules/events'

import { TEST_EVENT, withPermissions } from './msw/handlers'

/** QueryClient nuevo por test, sin reintentos para que los errores lleguen enseguida. */
export function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  })
}

interface IProvidersOptions {
  /** Entradas iniciales del `MemoryRouter`. Por defecto, el evento 1: `['/quinceanos/1']`. */
  initialEntries?: MemoryRouterProps['initialEntries']
  queryClient?: QueryClient
}

function createWrapper({
  initialEntries = ['/quinceanos/1'],
  queryClient = createTestQueryClient(),
}: IProvidersOptions) {
  // Las secciones de un evento se montan con él ya cargado (`EventScope`)
  if (initialEntries[0] === '/quinceanos/1') {
    queryClient.setQueryData(eventsKeys.detail(TEST_EVENT.id), withPermissions(TEST_EVENT))
  }
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
      </QueryClientProvider>
    )
  }
  return { Wrapper, queryClient }
}

/** Renderiza con `QueryClientProvider` + `MemoryRouter`. Devuelve también `user` (user-event). */
export function renderWithProviders(
  ui: ReactElement,
  options: IProvidersOptions & Omit<RenderOptions, 'wrapper'> = {},
) {
  const { initialEntries, queryClient: client, ...renderOptions } = options
  const { Wrapper, queryClient } = createWrapper({ initialEntries, queryClient: client })
  return {
    user: userEvent.setup(),
    queryClient,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  }
}

/** Igual que `renderWithProviders`, para hooks. */
export function renderHookWithProviders<TResult>(
  hook: () => TResult,
  options: IProvidersOptions = {},
) {
  const { Wrapper, queryClient } = createWrapper(options)
  return { queryClient, ...renderHook(hook, { wrapper: Wrapper }) }
}
