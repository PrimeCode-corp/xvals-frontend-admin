import { Copy } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/shared/components/ui/button'
import { copyToClipboard } from '@/shared/utils/clipboard'

import { webInvitationStyles as styles } from '../web-invitation.styles'

/** Un token con su botón de copiar. Si el navegador no deja copiar, no lo repite en el toast. */
export function TokenField({ label, value }: { label: string; value: string }) {
  const copy = async () => {
    if (await copyToClipboard(value)) toast.success(`${label} copiado`)
    else toast.error(`No se pudo copiar el ${label}`, { description: 'Selecciónalo y cópialo.' })
  }

  return (
    <div>
      <span className={styles.factLabel}>{label}</span>
      <div className={styles.tokenRow}>
        <code className={styles.token} aria-label={label}>
          {value}
        </code>
        <Button
          variant="outline"
          size="icon-sm"
          title="Copiar"
          aria-label={`Copiar ${label}`}
          onClick={() => void copy()}
        >
          <Copy />
        </Button>
      </div>
    </div>
  )
}
