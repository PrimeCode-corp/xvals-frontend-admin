import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/components/ui/button'
import { Spinner } from '@/shared/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'

import { useAccount } from '../../hooks/useAccount'
import { AccountCard } from './components/AccountCard'
import type { IHostEvent } from './components/CreateUserDialog'
import { PasswordCard } from './components/PasswordCard'
import { SessionsCard } from './components/SessionsCard'
import { TwoFactorCard } from './components/TwoFactorCard'
import { UsersCard } from './components/UsersCard'
import { securityStyles as styles } from './security.styles'

type SecurityTab = 'cuenta' | 'usuarios'

interface ISecurityPageProps {
  /** Quinceaños sin anfitrión, para crear uno. Los pasa el router: `events` importa este módulo. */
  hostEvents?: readonly IHostEvent[]
}

export function SecurityPage({ hostEvents }: ISecurityPageProps) {
  const { data: account, isPending, isError, error, refetch } = useAccount()
  // Quien puede dar algún rol gestiona usuarios en una segunda pestaña.
  const canManageUsers = (account?.roles_asignables.length ?? 0) > 0
  const [tab, setTab] = useState<SecurityTab>('cuenta')

  const accountContent = account && (
    <div className={styles.grid}>
      {/* key: si cambia la cuenta (otro usuario), el formulario arranca de cero */}
      <AccountCard key={account.id} account={account} />
      <PasswordCard passwordChangedAt={account.password_cambiada_en} />
      <TwoFactorCard status={account.dos_pasos} />
      <div className={styles.wide}>
        <SessionsCard />
      </div>
    </div>
  )

  return (
    <section className={styles.page}>
      <PageHeader
        icon={ShieldCheck}
        title="Seguridad"
        description="Tus datos, tu contraseña, la verificación en dos pasos y los dispositivos con sesión abierta."
      />

      {isPending && (
        <p className={styles.loading}>
          <Spinner aria-hidden /> Cargando tu cuenta…
        </p>
      )}

      {isError && (
        <Callout tone="danger" title={getErrorMessage(error)}>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            Reintentar
          </Button>
        </Callout>
      )}

      {account &&
        (canManageUsers ? (
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as SecurityTab)}
            className={styles.tabs}
          >
            <TabsList>
              <TabsTrigger value="cuenta">Mi cuenta</TabsTrigger>
              <TabsTrigger value="usuarios">Usuarios</TabsTrigger>
            </TabsList>
            <TabsContent value="cuenta">{accountContent}</TabsContent>
            <TabsContent value="usuarios">
              <UsersCard onOpenMyAccount={() => setTab('cuenta')} hostEvents={hostEvents} />
            </TabsContent>
          </Tabs>
        ) : (
          accountContent
        ))}
    </section>
  )
}
