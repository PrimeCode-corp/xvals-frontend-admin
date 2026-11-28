import { Mail, MessageCircle } from 'lucide-react'

import type { DeliveryChannel } from '../types/deliveries.schemas'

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
    confirm:
      '¿Enviar la invitación por WhatsApp a todos los participantes que aún no la recibieron?',
  },
  correo: {
    label: 'Correo',
    icon: Mail,
    endpoint: '/invitados/enviar-masivo-correo/',
    description: 'Correo HTML con botón de confirmación vía Mailtrap',
    confirm:
      '¿Enviar la invitación por correo a todos los participantes con correo que aún no la recibieron?',
  },
} as const satisfies Record<DeliveryChannel, unknown>
