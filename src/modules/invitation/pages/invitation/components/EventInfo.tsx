import { Bell, CalendarDays, Check, Clock, MapPin, Shirt, Ticket, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'

import type { Invitation } from '../../../types/invitation.schemas'
import { invitationStyles as styles } from '../invitation.styles'

function formatEventDate(fecha: string, hora: string | null | undefined): string {
  const date = new Date(`${fecha}T00:00:00`).toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return hora ? `${date} · ${hora.slice(0, 5)}` : date
}

function InfoItem({
  icon,
  label,
  children,
}: {
  icon: ReactNode
  label: string
  children: ReactNode
}) {
  return (
    <div className={styles.infoItem}>
      <span className={styles.infoIcon}>{icon}</span>
      <div className={styles.infoText}>
        <span className={styles.infoLabel}>{label}</span>
        {children}
      </div>
    </div>
  )
}

function ResponseBadge({ status }: { status: Invitation['estado'] }) {
  if (status === 'confirmado') {
    return (
      <ToneBadge tone="success" icon={Check}>
        Confirmado
      </ToneBadge>
    )
  }
  if (status === 'rechazado') {
    return (
      <ToneBadge tone="danger" icon={X}>
        No asistirá
      </ToneBadge>
    )
  }
  return (
    <ToneBadge tone="warning" icon={Clock}>
      Pendiente
    </ToneBadge>
  )
}

/** Fecha, pases, lugar, vestimenta y estado de la respuesta. */
export function EventInfo({ invitation }: { invitation: Invitation }) {
  const event = invitation.evento

  return (
    <>
      <div className={styles.infoGrid}>
        {event?.fecha && (
          <InfoItem icon={<CalendarDays />} label="Fecha">
            <span className={styles.infoValue}>{formatEventDate(event.fecha, event.hora)}</span>
          </InfoItem>
        )}
        <InfoItem icon={<Ticket />} label="Pases asignados">
          <span className={styles.infoValue}>
            {invitation.pases_asignados} {invitation.pases_asignados === 1 ? 'persona' : 'personas'}
          </span>
        </InfoItem>
        <InfoItem icon={<MapPin />} label="Recepción">
          <span className={styles.infoValue}>{event?.lugar_nombre || 'Local Principal'}</span>
        </InfoItem>
        <InfoItem icon={<Shirt />} label="Vestimenta">
          <span className={styles.infoValue}>{event?.codigo_vestimenta || 'Elegante'}</span>
        </InfoItem>
        <InfoItem icon={<Bell />} label="Tu respuesta">
          <ResponseBadge status={invitation.estado} />
        </InfoItem>
      </div>

      {event?.lugar_maps_url && (
        <div className={styles.mapRow}>
          <Button
            variant="outline"
            className={styles.pillOutline}
            nativeButton={false}
            render={<a href={event.lugar_maps_url} target="_blank" rel="noreferrer" />}
          >
            <MapPin /> Ver ubicación
          </Button>
        </div>
      )}
    </>
  )
}
