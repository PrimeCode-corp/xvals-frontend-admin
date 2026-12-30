import { MessagesSquare } from 'lucide-react'

import { LinksUnavailableNotice } from '@/modules/events'
import { useParticipants } from '@/modules/participants'
import { EmptyState } from '@/shared/components/empty-state'
import { PageHeader } from '@/shared/components/page-header'
import { Card } from '@/shared/components/ui/card'

import { selectSelectedId, useChatConversationStore } from '../../stores/chat.store'
import { chatStyles as styles } from './chat.styles'
import { ChatContactList } from './components/ChatContactList'
import { ChatConversation } from './components/ChatConversation'

export function ChatPage() {
  const { data: participants = [], isPending } = useParticipants()
  const storedId = useChatConversationStore(selectSelectedId)

  // Sin selección (o si el invitado ya no existe), se abre el primero de la lista.
  const selected = participants.find((p) => p.id === storedId) ?? participants[0] ?? null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={MessagesSquare}
        title="Chat con invitados"
        description="Conversaciones de WhatsApp con cada participante: envía mensajes libres o la plantilla oficial."
      />

      <LinksUnavailableNotice />

      <Card className={styles.layout}>
        <ChatContactList
          participants={participants}
          selectedId={selected?.id ?? null}
          isLoading={isPending}
        />
        {selected ? (
          <ChatConversation key={selected.id} participant={selected} />
        ) : (
          <EmptyState
            icon={MessagesSquare}
            title="Selecciona una conversación"
            description="Elige un participante de la lista para ver sus mensajes."
          />
        )}
      </Card>
    </section>
  )
}
