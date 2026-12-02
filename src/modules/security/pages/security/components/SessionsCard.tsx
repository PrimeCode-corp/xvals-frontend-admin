import { LogOut, MonitorSmartphone } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { getErrorMessage, getErrorStatus } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { ToneBadge } from '@/shared/components/tone-badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { Spinner } from '@/shared/components/ui/spinner'
import { formatDateTime, formatRelative } from '@/shared/utils/format-date'

import { useActiveSessions } from '../../../hooks/useActiveSessions'
import { useCloseOtherSessions } from '../../../hooks/useCloseOtherSessions'
import { useCloseSession } from '../../../hooks/useCloseSession'
import type { ActiveSession } from '../../../types/security.schemas'
import { securityCardStyles as styles } from '../security.styles'

function closedCountMessage(count: number): string {
  if (count === 0) return 'No había otras sesiones abiertas.'
  return count === 1 ? 'Cerramos 1 sesión.' : `Cerramos ${count} sesiones.`
}

/** Sesiones abiertas: dispositivo, IP y actividad; cerrar una o todas las demás. */
export function SessionsCard() {
  const { data: sessions, isPending, isError, error } = useActiveSessions()
  const closeOne = useCloseSession()
  const closeOthers = useCloseOtherSessions()
  const [toClose, setToClose] = useState<ActiveSession | null>(null)
  const [confirmOthers, setConfirmOthers] = useState(false)

  const others = sessions?.filter((session) => !session.actual) ?? []

  const onCloseOne = () => {
    if (!toClose) return
    closeOne.mutate(toClose.id, {
      onSuccess: () => toast.success('Cerramos la sesión.'),
      onError: (error) => {
        // 404: ya estaba cerrada (la lista se refresca igual); no es una alarma.
        if (getErrorStatus(error) === 404) toast.info('Esa sesión ya estaba cerrada.')
        else toast.error(getErrorMessage(error))
      },
      onSettled: () => setToClose(null),
    })
  }

  const onCloseOthers = () => {
    closeOthers.mutate(undefined, {
      onSuccess: (count) => toast.success(closedCountMessage(count)),
      onSettled: () => setConfirmOthers(false),
    })
  }

  return (
    <Card>
      <CardHeader className={styles.header}>
        <CardTitle>
          <MonitorSmartphone />
          Sesiones activas
        </CardTitle>
        <CardDescription>
          Dispositivos con tu sesión abierta. Cierra las que no reconozcas.
        </CardDescription>
        <CardAction>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmOthers(true)}
            disabled={others.length === 0}
          >
            <LogOut />
            Cerrar las demás sesiones
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {isPending && (
          <p className={styles.hint}>
            <Spinner aria-hidden /> Cargando sesiones…
          </p>
        )}
        {isError && <Callout tone="danger" title={getErrorMessage(error)} />}
        {sessions && (
          <ul className={styles.sessions} aria-label="Sesiones activas">
            {sessions.map((session) => (
              <li key={session.id} className={styles.session}>
                <div className={styles.sessionIcon} aria-hidden="true">
                  <MonitorSmartphone />
                </div>
                <div className={styles.sessionMain}>
                  <span className={styles.sessionTitle}>
                    {session.dispositivo || 'Dispositivo desconocido'}
                    {session.actual && (
                      <ToneBadge tone="success" size="sm">
                        Esta sesión
                      </ToneBadge>
                    )}
                  </span>
                  <span className={styles.sessionMeta} title={session.user_agent}>
                    <span>IP {session.ip ?? 'desconocida'}</span>
                    <span>Iniciada {formatDateTime(session.creada)}</span>
                    <span>
                      Última actividad{' '}
                      {formatRelative(session.ultima_actividad ?? session.creada) || '—'}
                    </span>
                  </span>
                </div>
                {!session.actual && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Cerrar la sesión de ${session.dispositivo || 'dispositivo desconocido'}`}
                    onClick={() => setToClose(session)}
                  >
                    Cerrar
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <AlertDialog open={toClose !== null} onOpenChange={(open) => !open && setToClose(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar la sesión de {toClose?.dispositivo}?</AlertDialogTitle>
            <AlertDialogDescription>
              Ese dispositivo tendrá que volver a iniciar sesión.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={onCloseOne}
              disabled={closeOne.isPending}
            >
              Cerrar sesión
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmOthers} onOpenChange={setConfirmOthers}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cerrar las demás sesiones?</AlertDialogTitle>
            <AlertDialogDescription>
              Todos los otros dispositivos tendrán que volver a iniciar sesión. Esta sigue abierta.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={onCloseOthers}
              disabled={closeOthers.isPending}
            >
              Cerrar las demás
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
