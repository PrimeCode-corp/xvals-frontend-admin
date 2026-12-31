import { KeyRound, TriangleAlert } from 'lucide-react'

import { Callout } from '@/shared/components/callout'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import { useWarnBeforeUnload } from '@/shared/hooks/use-warn-before-unload'

import type { IssuedCredential } from '../../../types/web-invitation.schemas'
import { webInvitationStyles as styles } from '../web-invitation.styles'
import { TokenField } from './TokenField'

interface IIssuedCredentialDialogProps {
  issued: IssuedCredential
  onClose: () => void
}

/** El par recién generado o rotado. Es la única vez que se ve el secret: solo se cierra con su botón. */
export function IssuedCredentialDialog({ issued, onClose }: IIssuedCredentialDialogProps) {
  useWarnBeforeUnload(true)

  return (
    <AlertDialog open>
      <AlertDialogContent className={styles.dialog}>
        <AlertDialogHeader>
          <AlertDialogTitle>Copia la credencial</AlertDialogTitle>
          <AlertDialogDescription>
            Es el par que debe llevar la tarjeta de este quinceaños. Con él, la tarjeta se despliega
            y abre las invitaciones.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className={styles.body}>
          <TokenField label="AUTH TOKEN" value={issued.credencial.auth_token} />
          <TokenField label="SECRET TOKEN" value={issued.secret_token} />
          <Callout
            tone="warning"
            icon={TriangleAlert}
            title="El SECRET TOKEN no se vuelve a mostrar"
          >
            Cópialo antes de cerrar. Si se pierde, hay que rotar la credencial y desplegar otra vez
            la tarjeta.
          </Callout>
        </div>
        <AlertDialogFooter>
          <Button onClick={onClose}>
            <KeyRound /> Ya la copié
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
