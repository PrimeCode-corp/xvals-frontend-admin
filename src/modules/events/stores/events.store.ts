import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'

export interface IEventsLastEventState {
  /** Último evento abierto. En las páginas sin evento en la URL, es el evento activo. */
  lastEventId: number | null
  remember: (id: number) => void
  reset: () => void
}

const INITIAL_STATE = { lastEventId: null } satisfies Pick<IEventsLastEventState, 'lastEventId'>

/** Recuerda el último evento abierto (solo su id: los datos están en TanStack Query). */
export const useEventsLastEventStore = create<IEventsLastEventState>()(
  devtools(
    persist(
      (set) => ({
        ...INITIAL_STATE,
        remember: (lastEventId) => set({ lastEventId }, false, 'events/remember'),
        reset: () => set({ ...INITIAL_STATE }, false, 'events/reset'),
      }),
      {
        name: 'events-storage',
        partialize: ({ lastEventId }) => ({ lastEventId }),
      },
    ),
    { name: 'EventsLastEventStore' },
  ),
)

export const selectLastEventId = (state: IEventsLastEventState) => state.lastEventId
export const selectRemember = (state: IEventsLastEventState) => state.remember
