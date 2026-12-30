import { useAttendanceFiltersStore } from '@/modules/attendance'
import { useChatConversationStore } from '@/modules/chat'
import { useDeliveriesFiltersStore } from '@/modules/deliveries'
import { useParticipantsFiltersStore } from '@/modules/participants'

/** Olvida búsquedas, filtros y la conversación abierta: son de los invitados de un evento. */
export function resetEventStores() {
  useAttendanceFiltersStore.getState().reset()
  useChatConversationStore.getState().reset()
  useDeliveriesFiltersStore.getState().reset()
  useParticipantsFiltersStore.getState().reset()
}
