import { AxiosError } from 'axios'
import { Crown, MailX } from 'lucide-react'
import { useParams } from 'react-router'

import { parseApiError } from '@/shared/api-client'
import { Wordmark } from '@/shared/components/brand'
import { INVITATION_HEADER_IMAGE_URL } from '@/shared/constants/brand'
import { cn } from '@/shared/utils/cn'
import { quinceaneraFullName } from '@/shared/utils/event-info'

import { useInvitation } from '../../hooks/useInvitation'
import { EventInfo } from './components/EventInfo'
import { InvitationResponseForm } from './components/InvitationResponseForm'
import { invitationStyles as styles } from './invitation.styles'

/** 410: ya pasó el evento. */
const EXPIRED_REASON = 'invitacion_expirada'

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase('es-PE') + text.slice(1)

/** Vista previa de la invitación (exige sesión; los invitados entran por el front público): datos del evento y confirmación de asistencia. */
export function InvitationPage() {
  const { token = '' } = useParams()
  const { data: invitation, isPending, isError, error } = useInvitation(token)

  if (isPending) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={cn(styles.card, styles.stateCard)}>
            <div className={cn(styles.stateIcon, styles.spinning)}>
              <Crown />
            </div>
            <h3 className={styles.stateTitle}>Preparando tu invitación…</h3>
          </div>
        </div>
      </div>
    )
  }

  if (isError) {
    // Sin respuesta del servidor = problema de red; 401 = sin sesión; cualquier otro = enlace inválido.
    const networkError = error instanceof AxiosError && !error.response
    const needsSession = error instanceof AxiosError && error.response?.status === 401
    const expired = parseApiError(error)?.motivo === EXPIRED_REASON
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={cn(styles.card, styles.stateCard)}>
            <div className={cn(styles.stateIcon, styles.stateIconError)}>
              <MailX />
            </div>
            <h2 className={styles.stateTitle}>
              {needsSession
                ? 'Inicia sesión para ver esta vista previa'
                : expired
                  ? 'Esta invitación ya expiró'
                  : 'Invitación no encontrada'}
            </h2>
            <p className={styles.stateText}>
              {networkError
                ? 'Error al conectar con el servidor. Intenta de nuevo en unos momentos.'
                : needsSession
                  ? 'Esta página es del panel. Si eres un invitado, abre el enlace que recibiste.'
                  : expired
                    ? 'El evento ya pasó, así que este enlace dejó de funcionar.'
                    : 'No pudimos encontrar tu invitación. Por favor verifica el enlace.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const quinceanera = quinceaneraFullName(invitation.evento?.nombre_quinceanera)

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.hero}>
          <img
            src={INVITATION_HEADER_IMAGE_URL}
            alt={`XV de ${quinceanera}`}
            className={styles.heroImage}
          />
          <div className={styles.heroOverlay}>
            <span className={styles.heroTag}>Mis quince años</span>
            <h1 className={styles.heroTitle}>{capitalize(quinceanera)}</h1>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.welcome}>
            <span className={styles.badge}>Invitación</span>
            <h2 className={styles.greeting}>¡Hola, {invitation.nombre_completo}!</h2>
            <p className={styles.invitationText}>
              Te invito a celebrar conmigo este día tan especial. Tu compañía hará la noche aún más
              mágica.
            </p>
          </div>

          <EventInfo invitation={invitation} />

          <InvitationResponseForm token={token} invitation={invitation} />

          <p className={styles.footerNote}>
            Esperamos contar con tu compañía para celebrar este momento tan especial.
          </p>
        </div>

        <footer className={styles.brand}>
          <span>Invitación creada con</span>
          <Wordmark className={styles.brandLogo} />
        </footer>
      </div>
    </div>
  )
}
