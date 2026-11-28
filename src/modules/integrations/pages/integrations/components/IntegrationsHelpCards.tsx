import { BookOpen, ExternalLink } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card'

import { integrationsStyles as styles } from '../integrations.styles'

/** Pasos para obtener las credenciales de Meta. */
export function WabaHelpCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className={styles.cardTitle}>
          <BookOpen /> ¿Dónde obtengo las credenciales de Meta?
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.helpBody}>
        <ol className={styles.steps}>
          <li>
            Entra a{' '}
            <a
              className={styles.link}
              href="https://developers.facebook.com"
              target="_blank"
              rel="noreferrer"
            >
              Meta for Developers <ExternalLink className={styles.linkIcon} />
            </a>
            .
          </li>
          <li>
            Abre tu app → <strong className={styles.strong}>WhatsApp</strong> →{' '}
            <strong className={styles.strong}>Configuración de la API</strong>.
          </li>
          <li>
            Copia el <strong className={styles.strong}>Phone Number ID</strong> y el{' '}
            <strong className={styles.strong}>WABA ID</strong>.
          </li>
          <li>
            Genera un <strong className={styles.strong}>token permanente</strong> en Usuarios del
            sistema del Business Manager.
          </li>
        </ol>
      </CardContent>
    </Card>
  )
}

/** Pasos para obtener las credenciales de Mailtrap (Sandbox y Producción). */
export function MailtrapHelpCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className={styles.cardTitle}>
          <BookOpen /> ¿Dónde obtengo las credenciales de Mailtrap?
        </CardTitle>
      </CardHeader>
      <CardContent className={styles.helpBody}>
        <div>
          <span className={styles.helpLabel}>Sandbox (pruebas)</span>
          <ol className={styles.steps}>
            <li>
              Entra a{' '}
              <a
                className={styles.link}
                href="https://mailtrap.io"
                target="_blank"
                rel="noreferrer"
              >
                mailtrap.io <ExternalLink className={styles.linkIcon} />
              </a>{' '}
              → <strong className={styles.strong}>Email Testing</strong> →{' '}
              <strong className={styles.strong}>Inboxes</strong> y abre tu inbox.
            </li>
            <li>
              El <strong className={styles.strong}>Inbox ID</strong> es el número que aparece en la
              URL del inbox.
            </li>
            <li>
              En <strong className={styles.strong}>Settings → API Tokens</strong> crea un token con
              acceso a ese inbox.
            </li>
          </ol>
        </div>
        <div>
          <span className={styles.helpLabel}>Producción (envío real)</span>
          <ol className={styles.steps}>
            <li>
              En <strong className={styles.strong}>Sending Domains</strong> agrega tu dominio y
              verifica los registros DNS.
            </li>
            <li>
              Copia el <strong className={styles.strong}>API token</strong> del dominio (pestaña
              Integration → API).
            </li>
            <li>
              Usa un remitente de ese dominio, por ejemplo{' '}
              <code className={styles.code}>invitaciones@tudominio.com</code>.
            </li>
          </ol>
        </div>
      </CardContent>
    </Card>
  )
}
