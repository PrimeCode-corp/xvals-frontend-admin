import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export interface IChatConversationState {
  /** Invitado elegido. `null` = el primero de la lista. */
  selectedId: number | null
  search: string
  select: (id: number) => void
  setSearch: (search: string) => void
  reset: () => void
}

const INITIAL_STATE = {
  selectedId: null,
  search: '',
} satisfies Pick<IChatConversationState, 'selectedId' | 'search'>

/** Conversación abierta y búsqueda de la lista de contactos. */
export const useChatConversationStore = create<IChatConversationState>()(
  devtools(
    (set) => ({
      ...INITIAL_STATE,
      select: (selectedId) => set({ selectedId }, false, 'chat/select'),
      setSearch: (search) => set({ search }, false, 'chat/setSearch'),
      reset: () => set({ ...INITIAL_STATE }, false, 'chat/reset'),
    }),
    { name: 'ChatConversationStore' },
  ),
)

export const selectSelectedId = (state: IChatConversationState) => state.selectedId
export const selectSearch = (state: IChatConversationState) => state.search
export const selectSelect = (state: IChatConversationState) => state.select
export const selectSetSearch = (state: IChatConversationState) => state.setSearch
