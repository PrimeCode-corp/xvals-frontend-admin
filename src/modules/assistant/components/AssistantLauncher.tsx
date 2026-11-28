import { Bot, X } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

import {
  selectClose,
  selectIsOpen,
  selectToggle,
  useAssistantWidgetStore,
} from '../stores/assistant.store'
import { AssistantChat } from './AssistantChat'
import { assistantLauncherStyles as styles } from './AssistantLauncher.styles'

/**
 * Botón flotante que abre el chat del asistente.
 * El chat queda montado (oculto) al cerrarlo para conservar la conversación.
 */
export function AssistantLauncher() {
  const isOpen = useAssistantWidgetStore(selectIsOpen)
  const close = useAssistantWidgetStore(selectClose)
  const toggle = useAssistantWidgetStore(selectToggle)

  return (
    <div className={styles.root}>
      <div hidden={!isOpen}>
        <AssistantChat floating onClose={close} />
      </div>
      <Button
        className={styles.button}
        onClick={toggle}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Cerrar asistente' : 'Abrir asistente virtual'}
        title={isOpen ? 'Cerrar asistente' : 'Asistente virtual'}
      >
        {isOpen ? <X /> : <Bot />}
      </Button>
    </div>
  )
}
