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

import type { DeliveryStatus, ParticipantStatus } from '../types/participants.schemas'

interface IStatusConfig {
  tone: Tone
  icon: LucideIcon
  label: string
}

export const PARTICIPANT_STATUS: Record<ParticipantStatus, IStatusConfig> = {
  confirmado: { tone: 'success', icon: CircleCheck, label: 'Confirmado' },
  pendiente: { tone: 'warning', icon: Clock, label: 'Pendiente' },
  rechazado: { tone: 'danger', icon: CircleX, label: 'No asistirá' },
  cancelado: { tone: 'neutral', icon: Ban, label: 'Cancelado' },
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

export const PARTICIPANTS_PAGE_SIZE = 10
