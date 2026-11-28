import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

import type { DeliveryChannel } from '../types/deliveries.schemas'

export type DeliveryChannelFilter = 'todos' | DeliveryChannel
export type DeliveryResultFilter = 'todos' | 'exitoso' | 'fallido'

export interface IDeliveriesFiltersState {
  search: string
  channel: DeliveryChannelFilter
  result: DeliveryResultFilter
  page: number
  setSearch: (search: string) => void
  setChannel: (channel: DeliveryChannelFilter) => void
  setResult: (result: DeliveryResultFilter) => void
  setPage: (page: number) => void
  reset: () => void
}

const INITIAL_STATE = {
  search: '',
  channel: 'todos',
  result: 'todos',
  page: 1,
} satisfies Pick<IDeliveriesFiltersState, 'search' | 'channel' | 'result' | 'page'>

/** Filtros y página del historial de envíos. */
export const useDeliveriesFiltersStore = create<IDeliveriesFiltersState>()(
  devtools(
    (set) => ({
      ...INITIAL_STATE,
      // Cambiar un filtro vuelve a la primera página.
      setSearch: (search) => set({ search, page: 1 }, false, 'deliveries/setSearch'),
      setChannel: (channel) => set({ channel, page: 1 }, false, 'deliveries/setChannel'),
      setResult: (result) => set({ result, page: 1 }, false, 'deliveries/setResult'),
      setPage: (page) => set({ page }, false, 'deliveries/setPage'),
      reset: () => set({ ...INITIAL_STATE }, false, 'deliveries/reset'),
    }),
    { name: 'DeliveriesFiltersStore' },
  ),
)

export const selectSearch = (state: IDeliveriesFiltersState) => state.search
export const selectChannel = (state: IDeliveriesFiltersState) => state.channel
export const selectResult = (state: IDeliveriesFiltersState) => state.result
export const selectPage = (state: IDeliveriesFiltersState) => state.page
export const selectSetSearch = (state: IDeliveriesFiltersState) => state.setSearch
export const selectSetChannel = (state: IDeliveriesFiltersState) => state.setChannel
export const selectSetResult = (state: IDeliveriesFiltersState) => state.setResult
export const selectSetPage = (state: IDeliveriesFiltersState) => state.setPage
