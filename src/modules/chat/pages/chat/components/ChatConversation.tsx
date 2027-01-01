import { zodResolver } from '@hookform/resolvers/zod'
import {
  Check,
  CheckCheck,
  CircleAlert,
  FlaskConical,
  Link,
  MessageCircle,
  Send,
  SendHorizontal,
  Smartphone,
  Ticket,
} from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { useGuestLinkBlockedReason } from '@/modules/events'
import {
  type DeliveryStatus,
  type Participant,
  ParticipantStatusBadge,
  useSendParticipantWhatsApp,
} from '@/modules/participants'
import { EmptyState } from '@/shared/components/empty-state'
import { InitialsAvatar } from '@/shared/components/initials-avatar'
import { Button } from '@/shared/components/ui/button'
import { Field } from '@/shared/components/ui/field'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import { copyToClipboard } from '@/shared/utils/clipboard'
import { cn } from '@/shared/utils/cn'
import { formatTime } from '@/shared/utils/format-date'

import { HOST_SENDER } from '../../../constants/chat.constants'
import {
  useChatMessages,
  useSendChatMessage,
  useSimulateReply,
} from '../../../hooks/useChatMessages'
import { useInvalidateConversation } from '../../../hooks/useInvalidateConversation'
import {
  type ChatComposerFormValues,
  chatComposerFormSchema,
  type ChatMessage,
} from '../../../types/chat.schemas'
import { chatStyles as styles } from '../chat.styles'

const COMPOSER_DEFAULT_VALUES: ChatComposerFormValues = { texto: '' }

function MessageStatus({ status }: { status: DeliveryStatus | null | undefined }) {
  if (status === 'fallido') return <CircleAlert />
  if (status === 'leido') return <CheckCheck className={styles.readIcon} />
  if (status === 'entregado') return <CheckCheck />
  if (status === 'enviado') return <Check />
  return null
}

function MessageBubble({ message: m }: { message: ChatMessage }) {
  const isOut = m.remitente === HOST_SENDER
  const failed = m.estado === 'fallido'

  return (
    <div className={cn(styles.msgRow, isOut && styles.msgRowOut)}>
      <div
        className={cn(styles.msg, isOut ? styles.msgOut : styles.msgIn, failed && styles.msgFailed)}
        title={failed ? (m.error_detalle ?? undefined) : undefined}
      >
        {m.texto}
        <div className={styles.msgMeta}>
          {formatTime(m.creado_en)}
          {isOut && <MessageStatus status={m.estado} />}
        </div>
      </div>
    </div>
  )
}

/** Conversación de WhatsApp con un invitado: historial, plantilla oficial y mensajes libres. */
export function ChatConversation({ participant }: { participant: Participant }) {
  const { data: messages = [], isPending } = useChatMessages(participant.id)
  const sendMessage = useSendChatMessage()
  const sendTemplate = useSendParticipantWhatsApp()
  const simulateReply = useSimulateReply()
  const invalidateConversation = useInvalidateConversation()
  const endRef = useRef<HTMLDivElement>(null)

  const sending = sendMessage.isPending || sendTemplate.isPending
  const hasPhone = Boolean(participant.telefono)

  const { register, handleSubmit, reset, control } = useForm<ChatComposerFormValues>({
    resolver: zodResolver(chatComposerFormSchema),
    defaultValues: COMPOSER_DEFAULT_VALUES,
  })
  const texto = useWatch({ control, name: 'texto' })

  // Mantiene visible el último mensaje.
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
  }, [messages])

  const onSend = (values: ChatComposerFormValues) => {
    reset(COMPOSER_DEFAULT_VALUES)
    sendMessage.mutate({ participant, texto: values.texto })
  }

  const onSendTemplate = () => {
    sendTemplate.mutate(participant, {
      onSettled: () => invalidateConversation(participant.id),
    })
  }

  const linkBlockedReason = useGuestLinkBlockedReason()
  const copyLink = async () => {
    const url = participant.enlace_invitacion
    toast.info((await copyToClipboard(url)) ? 'Enlace de invitación copiado' : url)
  }

  return (
    <section className={styles.mainPane}>
      <header className={styles.mainHead}>
        <InitialsAvatar name={participant.nombre_completo} size="lg" />
        <div className={styles.mainHeadInfo}>
          <h4 className={styles.mainHeadName}>{participant.nombre_visible}</h4>
          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <Smartphone />{' '}
              {participant.telefono || (participant.anonimizado ? 'Datos retirados' : 'Sin número')}
            </span>
            <span className={styles.metaItem}>
              <Ticket /> {participant.pases_totales} pase(s)
            </span>
            <ParticipantStatusBadge status={participant.estado} size="sm" />
          </div>
        </div>
        <div className={styles.headActions}>
          {/* Con los datos retirados, su enlace no abre y no hay a dónde escribirle */}
          {!participant.anonimizado && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={linkBlockedReason !== null}
                title={linkBlockedReason ?? undefined}
                onClick={() => void copyLink()}
              >
                <Link /> Copiar enlace
              </Button>
              <Button
                size="sm"
                variant="whatsapp"
                onClick={onSendTemplate}
                disabled={sending || !hasPhone}
              >
                <Send /> Enviar invitación
              </Button>
            </>
          )}
        </div>
      </header>

      <div className={styles.stream}>
        {isPending ? (
          <div className={styles.loading}>
            <Spinner /> Cargando conversación…
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={MessageCircle}
            title="Sin mensajes todavía"
            description={
              participant.anonimizado
                ? `No hubo conversación con ${participant.nombre_visible}.`
                : `Aún no hay conversación con ${participant.nombre_visible}. Envía la invitación oficial para iniciarla.`
            }
            action={
              !participant.anonimizado && (
                <div className={styles.emptyActions}>
                  <Button
                    variant="whatsapp"
                    onClick={onSendTemplate}
                    disabled={sending || !hasPhone}
                  >
                    <Send /> Enviar invitación
                  </Button>
                  <Button variant="outline" onClick={() => simulateReply.mutate(participant)}>
                    <FlaskConical /> Simular respuesta
                  </Button>
                </div>
              )
            }
          />
        ) : (
          messages.map((m) => <MessageBubble key={m.id} message={m} />)
        )}
        <div ref={endRef} />
      </div>

      {participant.anonimizado ? (
        <p className={styles.composerClosed}>
          Sus datos de contacto se retiraron: ya no se le puede escribir.
        </p>
      ) : (
        <form noValidate className={styles.composer} onSubmit={handleSubmit(onSend)}>
          <Field className={styles.composerField}>
            <Input
              placeholder={`Escribe un mensaje para ${participant.nombre_visible}…`}
              aria-label="Mensaje"
              autoComplete="off"
              disabled={sending}
              {...register('texto')}
            />
          </Field>
          <Button
            type="button"
            variant="ghost"
            onClick={() => simulateReply.mutate(participant)}
            title="Simular que el invitado responde"
          >
            <FlaskConical /> Simular
          </Button>
          <Button type="submit" disabled={!texto.trim() || sending || !hasPhone}>
            {sendMessage.isPending ? <Spinner /> : <SendHorizontal />} Enviar
          </Button>
        </form>
      )}
    </section>
  )
}
