import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useEventId } from '@/modules/events'
import { type Participant, useInvalidateParticipants } from '@/modules/participants'

import { SAMPLE_REPLIES } from '../constants/chat.constants'
import { chatKeys } from '../constants/chat.keys'
import { chatService } from '../services/chat.service'

/** Conversación de WhatsApp con un invitado. No consulta nada si no hay invitado elegido. */
export function useChatMessages(participantId: number | null) {
  const eventId = useEventId()

  return useQuery({
    queryKey: chatKeys.conversation(eventId, participantId ?? 0),
    queryFn: () => chatService.listMessages(eventId, participantId ?? 0),
    enabled: participantId !== null,
  })
}

interface ISendMessageVariables {
  participant: Participant
  texto: string
}

/** Envía un mensaje libre y refresca la conversación (también si falla: queda en el historial). */
export function useSendChatMessage() {
  const queryClient = useQueryClient()
  const eventId = useEventId()

  return useMutation({
    mutationKey: chatKeys.send(),
    mutationFn: ({ participant, texto }: ISendMessageVariables) =>
      chatService.sendMessage(eventId, participant.id, texto),
    onSuccess: (_data, { participant }) => {
      toast.success(`Mensaje enviado a ${participant.nombre_completo}`)
    },
    onSettled: (_data, _error, { participant }) =>
      queryClient.invalidateQueries({ queryKey: chatKeys.conversation(eventId, participant.id) }),
  })
}

/** Simula una respuesta del invitado con un texto de ejemplo al azar. */
export function useSimulateReply() {
  const queryClient = useQueryClient()
  const eventId = useEventId()
  const invalidateParticipants = useInvalidateParticipants()

  return useMutation({
    mutationKey: chatKeys.simulateReply(),
    mutationFn: (participant: Participant) => {
      const texto = SAMPLE_REPLIES[Math.floor(Math.random() * SAMPLE_REPLIES.length)]
      return chatService.simulateReply(eventId, participant.id, texto)
    },
    onSuccess: (_data, participant) => {
      toast.info(`Respuesta simulada de ${participant.nombre_completo}`)
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: chatKeys.conversation(eventId, participant.id) }),
        invalidateParticipants(),
      ])
    },
  })
}
