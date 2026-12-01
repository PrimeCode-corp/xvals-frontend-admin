import { Mail, MessageCircle } from 'lucide-react'

import type { DeliveryChannel, MassSendAudience } from '../types/deliveries.schemas'

export const DELIVERIES_ROUTES = {
  PAGE: '/envios',
} as const

export const DELIVERIES_PAGE_SIZE = 12

export const DELIVERY_CHANNELS = {
  whatsapp: {
    label: 'WhatsApp',
    icon: MessageCircle,
    endpoint: '/invitados/enviar-masivo-waba/',
    description: 'Plantilla aprobada de Meta con imagen y enlace único',
    /** Sujeto del diálogo de confirmación (se completa con los filtros elegidos). */
    recipients: 'los participantes',
  },
  correo: {
    label: 'Correo',
    icon: Mail,
    endpoint: '/invitados/enviar-masivo-correo/',
    description: 'Correo HTML con botón de confirmación vía Mailtrap',
    recipients: 'los participantes con correo',
  },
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
