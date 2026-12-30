import { Unlink } from 'lucide-react'

import { Callout } from '@/shared/components/callout'

import { useEventId } from '../../hooks/useEventId'
import { useEvent } from '../../hooks/useEvents'

/** Aviso en las pantallas de envío: los enlaces de este evento todavía no abren. */
export function LinksUnavailableNotice() {
  const { data: event } = useEvent(useEventId())
  if (!event || event.enlace_disponible) return null

  return (
    <Callout
      tone="warning"
      icon={Unlink}
      title="Los enlaces de los invitados de este quinceaños todavía no abren."
    >
      Si envías ahora una invitación o un aviso, quien lo reciba no podrá abrir su enlace. Puedes
      seguir registrando invitados.
    </Callout>
  )
}
