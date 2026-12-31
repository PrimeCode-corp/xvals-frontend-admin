import { Mail, MessageCircle } from 'lucide-react'

import type { DeliveryChannel, MassSendAudience } from '../types/deliveries.schemas'

export const DELIVERIES_ROUTES = {
  PAGE: '/envios',
} as const

export const DELIVERIES_PAGE_SIZE = 12

/** Canales del historial. Las invitaciones salen solo por correo; WhatsApp queda por lo ya emitido. */
export const DELIVERY_CHANNELS = {
  whatsapp: { label: 'WhatsApp', icon: MessageCircle },
  correo: { label: 'Correo', icon: Mail },
} as const satisfies Record<DeliveryChannel, unknown>

export const MASS_SEND_AUDIENCES = {
  todos: {
    label: 'Todos',
    description: 'Invitados activos, hayan respondido o no',
    button: 'todos',
    confirm: 'a todos',
  },
  pendientes: {
    label: 'Solo pendientes',
    description: 'Quienes aún no aceptan ni rechazan la invitación',
    button: 'pendientes',
    confirm: 'solo a los pendientes (sin respuesta) entre',
  },
} as const satisfies Record<MassSendAudience, unknown>

const BATCH_TYPE_LABELS: Record<string, string> = {
  invitacion: 'Invitación',
  pedir_datos: 'Pedido de datos faltantes',
  avisar_datos: 'Aviso de datos actualizados',
  cancelacion: 'Aviso de cancelación',
}

/** El aviso de cancelación no lleva a la invitación: sale aunque su enlace no abra. */
export const batchNeedsLink = (type: string) => type !== 'cancelacion'

/** Qué se estaba enviando en un lote. */
export const batchTypeLabel = (type: string) => BATCH_TYPE_LABELS[type] ?? 'Envío por correo'
