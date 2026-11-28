import { CircleCheck, CircleX, Clock } from 'lucide-react'

export const DASHBOARD_ROUTES = {
  HOME: '/',
} as const

/** Segmentos de la barra de confirmaciones, en orden. */
export const RSVP_SEGMENTS = [
  { key: 'confirmado', label: 'Confirmados', icon: CircleCheck },
  { key: 'pendiente', label: 'Pendientes', icon: Clock },
  { key: 'rechazado', label: 'No asistirán', icon: CircleX },
] as const
