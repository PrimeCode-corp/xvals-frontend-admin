import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

import type { ParticipantFilter } from '../utils/participants-stats'

export interface IParticipantsFiltersState {
  search: string
  filter: ParticipantFilter
  /** Solo los participantes con datos faltantes (se combina con el estado y la búsqueda). */
  onlyIncomplete: boolean
  page: number
  setSearch: (search: string) => void
  setFilter: (filter: ParticipantFilter) => void
  setOnlyIncomplete: (onlyIncomplete: boolean) => void
  setPage: (page: number) => void
  reset: () => void
}

const INITIAL_STATE = {
  search: '',
  filter: 'todos',
  onlyIncomplete: false,
  page: 1,
} satisfies Pick<IParticipantsFiltersState, 'search' | 'filter' | 'onlyIncomplete' | 'page'>

/** Búsqueda, filtro y página de la tabla de participantes (se conservan al cambiar de página). */
export const useParticipantsFiltersStore = create<IParticipantsFiltersState>()(
  devtools(
    (set) => ({
      ...INITIAL_STATE,
      // Cambiar la búsqueda o el filtro vuelve a la primera página.
      setSearch: (search) => set({ search, page: 1 }, false, 'participants/setSearch'),
      setFilter: (filter) => set({ filter, page: 1 }, false, 'participants/setFilter'),
      setOnlyIncomplete: (onlyIncomplete) =>
        set({ onlyIncomplete, page: 1 }, false, 'participants/setOnlyIncomplete'),
      setPage: (page) => set({ page }, false, 'participants/setPage'),
      reset: () => set({ ...INITIAL_STATE }, false, 'participants/reset'),
    }),
    { name: 'ParticipantsFiltersStore' },
  ),
)

export const selectSearch = (state: IParticipantsFiltersState) => state.search
export const selectFilter = (state: IParticipantsFiltersState) => state.filter
export const selectOnlyIncomplete = (state: IParticipantsFiltersState) => state.onlyIncomplete
export const selectSetOnlyIncomplete = (state: IParticipantsFiltersState) => state.setOnlyIncomplete
export const selectPage = (state: IParticipantsFiltersState) => state.page
export const selectSetSearch = (state: IParticipantsFiltersState) => state.setSearch
export const selectSetFilter = (state: IParticipantsFiltersState) => state.setFilter
export const selectSetPage = (state: IParticipantsFiltersState) => state.setPage
