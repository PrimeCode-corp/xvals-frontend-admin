import { CircleAlert, KeyRound, RotateCw, TriangleAlert } from 'lucide-react'
import { useState } from 'react'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Spinner } from '@/shared/components/ui/spinner'
import { formatDateTime } from '@/shared/utils/format-date'

import {
  useEventCredential,
  useIssueCredential,
  useRevokeCredential,
} from '../../../hooks/useWebInvitation'
import type { QuinceEvent } from '../../../types/events.schemas'
import type { EventCredential } from '../../../types/web-invitation.schemas'
import { hasOwnSite } from '../../../utils/web-invitation'
import { webInvitationStyles as styles } from '../web-invitation.styles'
import { ConfirmDialog } from './ConfirmDialog'
import { IssuedCredentialDialog } from './IssuedCredentialDialog'
import { TokenField } from './TokenField'

/** La credencial de API que usa la tarjeta: generarla, rotarla y revocarla. */
export function CredentialCard({ event }: { event: QuinceEvent }) {
  const { data: credential, error, refetch } = useEventCredential(event.id)
  const issue = useIssueCredential(event.id)
  const revoke = useRevokeCredential(event.id)
  const [confirming, setConfirming] = useState<'rotate' | 'revoke' | null>(null)
  const closeConfirm = () => setConfirming(null)
  const isActive = credential?.activa === true

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <KeyRound /> Credencial de la tarjeta
        </CardTitle>
        <CardDescription>
          Solo alcanza a los invitados de este quinceaños. Va dentro de su tarjeta.
        </CardDescription>
      </CardHeader>
      <CardContent className={styles.body}>
        {credential === undefined ? (
          error ? (
            <Callout tone="danger" icon={CircleAlert} title={getErrorMessage(error)}>
              <div className={styles.retry}>
                <Button variant="outline" size="sm" onClick={() => void refetch()}>
                  Reintentar
                </Button>
              </div>
            </Callout>
          ) : (
            <p className={styles.loading}>
              <Spinner aria-hidden /> Cargando la credencial…
            </p>
          )
        ) : (
          <>
            {/* Con sitio propio (formato anterior), su página puede usar otra credencial */}
            {!isActive && event.invitacion_web === 'publicada' && !hasOwnSite(event) && (
              <Callout
                tone="warning"
                icon={TriangleAlert}
                title="Está publicada, pero sin una credencial activa"
              >
                Su tarjeta no puede abrir las invitaciones. Genera una credencial y despliega la
                tarjeta con ella.
              </Callout>
            )}
            {credential ? (
              <CredentialDetails credential={credential} />
            ) : (
              <p className={styles.status}>Este quinceaños todavía no tiene una credencial.</p>
            )}
            <div className={styles.actions}>
              {isActive ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => setConfirming('rotate')}>
                    <RotateCw /> Rotar secret
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => setConfirming('revoke')}>
                    Revocar
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  disabled={issue.isPending}
                  onClick={() => issue.mutate('generate')}
                >
                  {issue.isPending ? <Spinner aria-hidden /> : <KeyRound />}
                  {credential ? 'Generar otra credencial' : 'Generar credencial'}
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>

      {confirming === 'rotate' && (
        <ConfirmDialog
          title="¿Rotar el secret de la credencial?"
          description="El AUTH TOKEN no cambia y el SECRET TOKEN actual deja de servir al momento. La tarjeta publicada deja de funcionar, y sus invitados no podrán abrir la invitación ni responder, hasta desplegarla con el par nuevo."
          action="Rotar secret"
          destructive
          isPending={issue.isPending}
          onConfirm={() => issue.mutate('rotate', { onSettled: closeConfirm })}
          onClose={closeConfirm}
        />
      )}
      {confirming === 'revoke' && (
        <ConfirmDialog
          title="¿Revocar la credencial?"
          description="Deja de servir al momento y no se puede recuperar. La tarjeta publicada deja de funcionar, y sus invitados no podrán abrir la invitación ni responder, hasta que generes otra credencial y la despliegues con el par nuevo."
          action="Revocar"
          destructive
          isPending={revoke.isPending}
          onConfirm={() => revoke.mutate(undefined, { onSettled: closeConfirm })}
          onClose={closeConfirm}
        />
      )}
      {/* `reset` borra el secret: no queda en la caché */}
      {issue.data && <IssuedCredentialDialog issued={issue.data} onClose={issue.reset} />}
    </Card>
  )
}

function CredentialDetails({ credential }: { credential: EventCredential }) {
  const { activa, auth_token, creada_en, rotada_en, ultimo_uso } = credential
  return (
    <>
      <div className={styles.status}>
        <ToneBadge tone={activa ? 'success' : 'danger'}>{activa ? 'Activa' : 'Revocada'}</ToneBadge>
      </div>
      <TokenField label="AUTH TOKEN" value={auth_token} />
      <dl className={styles.facts}>
        <Fact label="Creada" value={formatDateTime(creada_en)} />
        <Fact label="Rotada" value={formatDateTime(rotada_en) || 'Nunca'} />
        <Fact label="Último uso" value={formatDateTime(ultimo_uso) || 'Sin usar'} />
      </dl>
    </>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className={styles.factLabel}>{label}</dt>
      <dd className={styles.factValue}>{value}</dd>
    </div>
  )
}
