import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

import type { AttendanceFilter } from '../utils/attendance-list'

export interface IAttendanceFiltersState {
  search: string
  filter: AttendanceFilter
  setSearch: (search: string) => void
  setFilter: (filter: AttendanceFilter) => void
  reset: () => void
}

const INITIAL_STATE = {
  search: '',
  filter: 'todos',
} satisfies Pick<IAttendanceFiltersState, 'search' | 'filter'>

/** Búsqueda y filtro de la lista de asistencia (se conservan al cambiar de página). */
export const useAttendanceFiltersStore = create<IAttendanceFiltersState>()(
  devtools(
    (set) => ({
      ...INITIAL_STATE,
      setSearch: (search) => set({ search }, false, 'attendance/setSearch'),
      setFilter: (filter) => set({ filter }, false, 'attendance/setFilter'),
      reset: () => set({ ...INITIAL_STATE }, false, 'attendance/reset'),
    }),
    { name: 'AttendanceFiltersStore' },
  ),
)

export const selectSearch = (state: IAttendanceFiltersState) => state.search
export const selectFilter = (state: IAttendanceFiltersState) => state.filter
export const selectSetSearch = (state: IAttendanceFiltersState) => state.setSearch
export const selectSetFilter = (state: IAttendanceFiltersState) => state.setFilter
