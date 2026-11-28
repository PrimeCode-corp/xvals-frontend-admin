import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

export interface IAssistantWidgetState {
  isOpen: boolean
  open: () => void
  close: () => void
  toggle: () => void
  reset: () => void
}

const INITIAL_STATE = { isOpen: false } satisfies Pick<IAssistantWidgetState, 'isOpen'>

/** Si el chat flotante del asistente está abierto. */
export const useAssistantWidgetStore = create<IAssistantWidgetState>()(
  devtools(
    (set) => ({
      ...INITIAL_STATE,
      open: () => set({ isOpen: true }, false, 'assistant/open'),
      close: () => set({ isOpen: false }, false, 'assistant/close'),
      toggle: () => set((s) => ({ isOpen: !s.isOpen }), false, 'assistant/toggle'),
      reset: () => set({ ...INITIAL_STATE }, false, 'assistant/reset'),
    }),
    { name: 'AssistantWidgetStore' },
  ),
)

export const selectIsOpen = (state: IAssistantWidgetState) => state.isOpen
export const selectClose = (state: IAssistantWidgetState) => state.close
export const selectToggle = (state: IAssistantWidgetState) => state.toggle
