import { MessagesSquare, Plug, Send, UserPlus } from 'lucide-react'
import { Link } from 'react-router'

import { CHAT_ROUTES } from '@/modules/chat'
import { DELIVERIES_ROUTES } from '@/modules/deliveries'
import { INTEGRATIONS_ROUTES } from '@/modules/integrations'
import { PARTICIPANTS_ROUTES } from '@/modules/participants'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'

import { dashboardStyles as styles } from '../dashboard.styles'

const QUICK_ACTIONS = [
  { to: PARTICIPANTS_ROUTES.LIST, label: 'Registrar invitado', icon: UserPlus },
  { to: DELIVERIES_ROUTES.PAGE, label: 'Envío masivo', icon: Send },
  { to: CHAT_ROUTES.PAGE, label: 'Abrir chat', icon: MessagesSquare },
  { to: INTEGRATIONS_ROUTES.PAGE, label: 'Integraciones', icon: Plug },
] as const

export function QuickActionsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Accesos rápidos</CardTitle>
      </CardHeader>
      <CardContent className={styles.quickActions}>
        {QUICK_ACTIONS.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={styles.quickAction}>
            <Icon /> {label}
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}
