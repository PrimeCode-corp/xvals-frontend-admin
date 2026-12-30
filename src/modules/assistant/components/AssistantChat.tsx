import { zodResolver } from '@hookform/resolvers/zod'
import { Bot, SendHorizontal, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'

import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'
import { formatTime } from '@/shared/utils/format-date'

import {
  ASSISTANT_CHAT_SUGGESTION,
  ASSISTANT_INITIAL_SUGGESTIONS,
  ASSISTANT_OFFLINE_MESSAGE,
  ASSISTANT_WELCOME_MESSAGE,
} from '../constants/assistant.constants'
import { useAskAssistant } from '../hooks/useAskAssistant'
import {
  type AssistantMessageFormValues,
  assistantMessageFormSchema,
  type IAssistantMessage,
} from '../types/assistant.schemas'
import { parseMessage } from '../utils/format-message'
import { assistantChatStyles as styles } from './AssistantChat.styles'

const DEFAULT_VALUES: AssistantMessageFormValues = { message: '' }

const now = () => formatTime(new Date().toISOString())

function FormattedText({ text }: { text: string }) {
  return parseMessage(text).map((segments, lineIndex) => (
    <div key={lineIndex} className={styles.line}>
      {segments.map((segment, i) => {
        if (segment.type === 'bold') return <strong key={i}>{segment.value}</strong>
        if (segment.type === 'code') {
          return (
            <code key={i} className={styles.inlineCode}>
              {segment.value}
            </code>
          )
        }
        return segment.value
      })}
    </div>
  ))
}

interface IAssistantChatProps {
  /** Versión flotante (tamaño fijo y botón para cerrar). */
  floating?: boolean
  /** El chat con los invitados está disponible: ofrece simular un mensaje. */
  chatEnabled?: boolean
  onClose?: () => void
}

/** Chat con el asistente virtual de XVals: consultas libres y sugerencias rápidas. */
export function AssistantChat({
  floating = false,
  chatEnabled = false,
  onClose,
}: IAssistantChatProps) {
  const ask = useAskAssistant()
  const endRef = useRef<HTMLDivElement>(null)

  // La conversación solo vive en el navegador mientras el chat está montado.
  const [messages, setMessages] = useState<IAssistantMessage[]>(() => [
    { id: 0, sender: 'assistant', text: ASSISTANT_WELCOME_MESSAGE, timestamp: now() },
  ])
  // Las que manda el backend con cada respuesta; hasta la primera, las iniciales
  const [nextSuggestions, setNextSuggestions] = useState<readonly string[] | null>(null)
  const suggestions = nextSuggestions ?? [
    ...ASSISTANT_INITIAL_SUGGESTIONS,
    ...(chatEnabled ? [ASSISTANT_CHAT_SUGGESTION] : []),
  ]

  const { register, handleSubmit, reset, control } = useForm<AssistantMessageFormValues>({
    resolver: zodResolver(assistantMessageFormSchema),
    defaultValues: DEFAULT_VALUES,
  })
  const draft = useWatch({ control, name: 'message' })

  // Mantiene visible el último mensaje (y el indicador de "escribiendo").
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' })
  }, [messages, ask.isPending])

  // La lista solo crece: su longitud sirve de id único.
  const addMessage = (sender: IAssistantMessage['sender'], text: string) => {
    const timestamp = now()
    setMessages((prev) => [...prev, { id: prev.length, sender, text, timestamp }])
  }

  const send = (text: string) => {
    const message = text.trim()
    if (!message || ask.isPending) return
    addMessage('user', message)
    ask.mutate(message, {
      onSuccess: ({ reply, suggestions: next }) => {
        addMessage('assistant', reply)
        if (next?.length) setNextSuggestions(next)
      },
      onError: () => addMessage('assistant', ASSISTANT_OFFLINE_MESSAGE),
    })
  }

  const onSubmit = ({ message }: AssistantMessageFormValues) => {
    reset(DEFAULT_VALUES)
    send(message)
  }

  return (
    <section
      className={cn(styles.root, floating ? styles.floating : styles.embedded)}
      aria-label="Asistente virtual XVals"
    >
      <header className={styles.header}>
        <div className={styles.headerUser}>
          <div className={styles.avatar}>
            <Bot />
            <span className={styles.onlineDot} />
          </div>
          <div>
            <h3 className={styles.title}>Asistente Virtual XVals</h3>
            <span className={styles.subtitle}>En línea · Asesor de Eventos y WABA</span>
          </div>
        </div>
        {floating && onClose && (
          <Button
            variant="ghost"
            size="icon-sm"
            className={styles.closeButton}
            onClick={onClose}
            title="Minimizar chat"
            aria-label="Minimizar chat"
          >
            <X />
          </Button>
        )}
      </header>

      <div className={styles.messages} aria-live="polite">
        {messages.map((m) => {
          const isUser = m.sender === 'user'
          return (
            <div key={m.id} className={cn(styles.row, isUser && styles.rowUser)}>
              {!isUser && (
                <span className={styles.botAvatar}>
                  <Sparkles />
                </span>
              )}
              <div className={cn(styles.bubble, isUser ? styles.bubbleUser : styles.bubbleBot)}>
                <FormattedText text={m.text} />
                <span className={styles.time}>{m.timestamp}</span>
              </div>
            </div>
          )
        })}

        {ask.isPending && (
          <div className={styles.row}>
            <span className={styles.botAvatar}>
              <Sparkles />
            </span>
            <div
              className={cn(styles.bubble, styles.bubbleBot, styles.typing)}
              aria-label="El asistente está escribiendo"
            >
              <span className={styles.typingDot} />
              <span className={cn(styles.typingDot, styles.typingDot2)} />
              <span className={cn(styles.typingDot, styles.typingDot3)} />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {suggestions.length > 0 && (
        <div className={styles.suggestions}>
          {suggestions.map((suggestion) => (
            <Button
              key={suggestion}
              type="button"
              variant="outline"
              size="sm"
              className={styles.suggestion}
              disabled={ask.isPending}
              onClick={() => send(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      )}

      <form noValidate className={styles.inputBar} onSubmit={handleSubmit(onSubmit)}>
        <Field className={styles.inputField}>
          <Input
            placeholder="Escribe tu consulta o pide una estadística..."
            aria-label="Consulta para el asistente"
            autoComplete="off"
            disabled={ask.isPending}
            {...register('message')}
          />
        </Field>
        <Button
          type="submit"
          size="icon"
          disabled={!draft.trim() || ask.isPending}
          title="Enviar mensaje"
          aria-label="Enviar mensaje"
        >
          <SendHorizontal />
        </Button>
      </form>
    </section>
  )
}
