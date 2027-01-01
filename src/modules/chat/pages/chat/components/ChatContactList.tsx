import { Search } from 'lucide-react'

import { type Participant, ParticipantStatusBadge } from '@/modules/participants'
import { InitialsAvatar } from '@/shared/components/initials-avatar'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/shared/components/ui/input-group'
import { Spinner } from '@/shared/components/ui/spinner'

import {
  selectSearch,
  selectSelect,
  selectSetSearch,
  useChatConversationStore,
} from '../../../stores/chat.store'
import { chatStyles as styles } from '../chat.styles'

interface IChatContactListProps {
  participants: Participant[]
  selectedId: number | null
  isLoading: boolean
}

/** Lista de invitados con búsqueda por nombre o teléfono. */
export function ChatContactList({ participants, selectedId, isLoading }: IChatContactListProps) {
  const search = useChatConversationStore(selectSearch)
  const setSearch = useChatConversationStore(selectSetSearch)
  const select = useChatConversationStore(selectSelect)

  const q = search.trim().toLowerCase()
  const filtered = participants.filter(
    (p) => p.nombre_completo.toLowerCase().includes(q) || (p.telefono ?? '').includes(q),
  )

  return (
    <aside className={styles.listPane}>
      <div className={styles.listHead}>
        <div className={styles.listHeadRow}>
          <h3 className={styles.listTitle}>Conversaciones</h3>
          <span className={styles.count}>{participants.length}</span>
        </div>
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder="Buscar invitado o teléfono"
            aria-label="Buscar conversación"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </InputGroup>
      </div>
      <div className={styles.list}>
        {isLoading ? (
          <div className={styles.listMessage}>
            <Spinner /> Cargando…
          </div>
        ) : filtered.length === 0 ? (
          <p className={styles.listMessage}>No se encontraron participantes.</p>
        ) : (
          filtered.map((p) => (
            <button
              key={p.id}
              type="button"
              className={styles.contact}
              aria-current={p.id === selectedId ? 'true' : undefined}
              onClick={() => select(p.id)}
            >
              <InitialsAvatar name={p.nombre_completo} />
              <span className={styles.contactMain}>
                <span className={styles.contactName}>{p.nombre_visible}</span>
                <span className={styles.contactSub}>
                  {p.telefono || (p.anonimizado ? 'Datos retirados' : 'Sin celular')}
                </span>
              </span>
              <ParticipantStatusBadge status={p.estado} size="sm" />
            </button>
          ))
        )}
      </div>
    </aside>
  )
}
