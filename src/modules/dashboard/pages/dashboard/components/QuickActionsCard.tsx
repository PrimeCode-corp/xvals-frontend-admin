import { type LucideIcon, MessagesSquare, Plug, Send, UserPlus } from 'lucide-react'
import { Link } from 'react-router'

import { CHAT_ROUTES } from '@/modules/chat'
import { DELIVERIES_ROUTES } from '@/modules/deliveries'
import { INTEGRATIONS_ROUTES } from '@/modules/integrations'
import { PARTICIPANTS_ROUTES } from '@/modules/participants'
import { usePermissions } from '@/modules/security'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'
import type { Capability } from '@/shared/permissions'

import { dashboardStyles as styles } from '../dashboard.styles'

interface IQuickAction {
  to: string
  label: string
  icon: LucideIcon
  capability: Capability
}

const QUICK_ACTIONS: IQuickAction[] = [
  {
    to: PARTICIPANTS_ROUTES.LIST,
    label: 'Registrar invitado',
    icon: UserPlus,
    capability: 'participants.write',
  },
  { to: DELIVERIES_ROUTES.PAGE, label: 'Envío masivo', icon: Send, capability: 'deliveries.send' },
  { to: CHAT_ROUTES.PAGE, label: 'Abrir chat', icon: MessagesSquare, capability: 'chat.use' },
  {
    to: INTEGRATIONS_ROUTES.PAGE,
    label: 'Integraciones',
    icon: Plug,
    capability: 'integrations.manage',
  },
]

/** Accesos a acciones que escriben: solo los que el rol puede usar (sin ninguno, no se muestra). */
export function QuickActionsCard() {
  const { can } = usePermissions()
  const actions = QUICK_ACTIONS.filter((action) => can(action.capability))
  if (actions.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Accesos rápidos</CardTitle>
      </CardHeader>
      <CardContent className={styles.quickActions}>
        {actions.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className={styles.quickAction}>
            <Icon /> {label}
          </Link>
        ))}
      </CardContent>
    </Card>
  )
}
