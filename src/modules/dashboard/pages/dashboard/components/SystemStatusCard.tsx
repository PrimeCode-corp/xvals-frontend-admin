import { Activity, type LucideIcon, Mail, MessageCircle, Server } from 'lucide-react'

import type { SystemStatus } from '@/modules/system'
import { IconTile } from '@/shared/components/icon-tile'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import type { Tone } from '@/shared/types/tone'

import { dashboardStyles as styles } from '../dashboard.styles'

interface ISystemItem {
  icon: LucideIcon
  label: string
  detail: string
  badge: [Tone, string]
}

function getSystemItems(status: SystemStatus | undefined, apiOnline: boolean): ISystemItem[] {
  const db = status?.database
  const waba = status?.waba
  const correo = status?.correo
  return [
    {
      icon: Server,
      label: 'Backend y base de datos',
      detail: db ? `${db.engine ?? ''} · ${db.name ?? ''}` : 'Sin datos',
      badge: apiOnline && db?.connected ? ['success', 'Operativo'] : ['danger', 'Sin conexión'],
    },
    {
      icon: MessageCircle,
      label: 'WhatsApp Business (Meta)',
      detail: waba?.template_name
        ? `Plantilla: ${waba.template_name}`
        : 'Sin plantilla configurada',
      badge: !waba?.configured
        ? ['danger', 'Sin configurar']
        : waba.verified
          ? ['success', 'Verificado']
          : ['warning', 'Sin verificar'],
    },
    {
      icon: Mail,
      label: 'Correo (Mailtrap)',
      detail: correo?.sender_email || 'Remitente sin definir',
      badge: !correo?.configured
        ? ['danger', 'Sin configurar']
        : correo.sandbox
          ? ['warning', 'Sandbox']
          : ['success', 'Producción'],
    },
  ]
}

interface ISystemStatusCardProps {
  status: SystemStatus | undefined
  apiOnline: boolean
}

export function SystemStatusCard({ status, apiOnline }: ISystemStatusCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Activity /> Estado del sistema
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={styles.list}>
          {getSystemItems(status, apiOnline).map((item) => (
            <div key={item.label} className={styles.listItem}>
              <IconTile icon={item.icon} />
              <div className={styles.listMain}>
                <div className={styles.listTitle}>{item.label}</div>
                <div className={styles.listSub}>{item.detail}</div>
              </div>
              <ToneBadge tone={item.badge[0]} size="sm">
                {item.badge[1]}
              </ToneBadge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
