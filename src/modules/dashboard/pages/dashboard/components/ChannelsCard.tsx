import { Mail, MessageCircle, Send } from 'lucide-react'

import type { Participant } from '@/modules/participants'
import { IconTile } from '@/shared/components/icon-tile'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'

import { type IChannelSummary, summarizeChannel } from '../../../utils/dashboard-stats'
import { dashboardStyles as styles } from '../dashboard.styles'

function ChannelStats({ summary }: { summary: IChannelSummary }) {
  return (
    <div className={styles.channelStats}>
      <div className={styles.channelStat}>
        <span className={styles.channelStatLabel}>Enviados</span>
        <strong className={styles.channelStatValue}>{summary.sent}</strong>
      </div>
      <div className={styles.channelStat}>
        <span className={styles.channelStatLabel}>Fallidos</span>
        <strong className={styles.channelStatValue}>{summary.failed}</strong>
      </div>
      <div className={styles.channelStat}>
        <span className={styles.channelStatLabel}>Sin enviar</span>
        <strong className={styles.channelStatValue}>{summary.notSent}</strong>
      </div>
    </div>
  )
}

/** Último intento de envío registrado por invitado y canal. */
export function ChannelsCard({ participants }: { participants: Participant[] }) {
  const whatsapp = summarizeChannel(participants, (p) => p.ultimo_envio)
  // También a quien ya no tiene correo pero sí un envío: al retirar los datos, el correo se borra
  const email = summarizeChannel(
    participants.filter((p) => p.correo || p.ultimo_envio_correo),
    (p) => p.ultimo_envio_correo,
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Send /> Envíos de invitaciones
        </CardTitle>
        <CardDescription>Último intento registrado por invitado y canal</CardDescription>
      </CardHeader>
      <CardContent>
        {/* La invitación ya no sale por WhatsApp: solo se muestra si quedaron envíos de antes */}
        {whatsapp.sent + whatsapp.failed > 0 && (
          <div className={styles.channelBlock}>
            <div className={styles.channelHeading}>
              <IconTile icon={MessageCircle} tone="whatsapp" />
              <h4 className={styles.channelTitle}>WhatsApp</h4>
            </div>
            <ChannelStats summary={whatsapp} />
          </div>
        )}
        <div className={styles.channelBlock}>
          <div className={styles.channelHeading}>
            <IconTile icon={Mail} tone="primary" />
            <h4 className={styles.channelTitle}>Correo electrónico</h4>
            <span className={styles.channelNote}>· solo invitados con correo</span>
          </div>
          <ChannelStats summary={email} />
          {email.uncertain > 0 && (
            <p className={styles.channelNote}>
              {email.uncertain} sin confirmar: no sabemos si el correo llegó
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
