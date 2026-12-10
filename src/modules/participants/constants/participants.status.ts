import {
  Ban,
  Check,
  CheckCheck,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  type LucideIcon,
} from 'lucide-react'

import type { Tone } from '@/shared/types/tone'

import type {
  DeliveryStatus,
  NoticeChannel,
  ParticipantStatus,
} from '../types/participants.schemas'

interface IStatusConfig {
  tone: Tone
  icon: LucideIcon
  label: string
}

interface IParticipantStatusConfig extends IStatusConfig {
  /** Cómo se nombra en una frase a todos los de este estado ("Todos los confirmados"). */
  group: string
}

export const PARTICIPANT_STATUS: Record<ParticipantStatus, IParticipantStatusConfig> = {
  confirmado: { tone: 'success', icon: CircleCheck, label: 'Confirmado', group: 'los confirmados' },
  pendiente: { tone: 'warning', icon: Clock, label: 'Pendiente', group: 'los pendientes' },
  rechazado: { tone: 'danger', icon: CircleX, label: 'No asistirá', group: 'los que no asistirán' },
  cancelado: { tone: 'neutral', icon: Ban, label: 'Cancelado', group: 'los cancelados' },
}

export const DELIVERY_STATUS: Record<DeliveryStatus, IStatusConfig> = {
  en_cola: { tone: 'neutral', icon: Clock, label: 'En cola' },
  enviado: { tone: 'info', icon: Check, label: 'Enviado' },
  entregado: { tone: 'success', icon: CheckCheck, label: 'Entregado' },
  leido: { tone: 'primary', icon: CheckCheck, label: 'Leído' },
  fallido: { tone: 'danger', icon: CircleAlert, label: 'Fallido' },
}

/** Opciones de estado que se pueden elegir al editar. */
export const EDITABLE_STATUS_OPTIONS = [
  { value: 'pendiente', label: 'Pendiente' },
  { value: 'confirmado', label: 'Confirmado' },
  { value: 'rechazado', label: 'No asistirá' },
] as const

/** Canal del aviso al invitado (invitación cancelada o datos actualizados). */
export const NOTICE_CHANNEL_OPTIONS: { value: NoticeChannel; label: string }[] = [
  { value: 'auto', label: 'Canal preferido (o WhatsApp)' },
  { value: 'correo', label: 'Solo correo' },
  { value: 'whatsapp', label: 'Solo WhatsApp' },
]

export const PARTICIPANTS_PAGE_SIZE = 10
