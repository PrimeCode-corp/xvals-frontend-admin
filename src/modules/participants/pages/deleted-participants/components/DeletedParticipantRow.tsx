import { RotateCcw } from 'lucide-react'

import { CopyReferenceButton, ReferenceTag } from '@/shared/components/reference-tag'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Checkbox } from '@/shared/components/ui/checkbox'
import { countLabel } from '@/shared/utils/count-label'

import { AnonymizedBadge } from '../../../components/AnonymizedBadge'
import { ParticipantStatusBadge } from '../../../components/ParticipantStatusBadge'
import { RevokedLinkBadge } from '../../../components/RevokedLinkBadge'
import type { DeletedParticipant } from '../../../types/deleted-participants.schemas'
import { describeDeletion } from '../../../utils/deleted-participants'
import { deletedParticipantsStyles as styles } from '../deleted-participants.styles'
import { CancellationNoticeBadge } from './CancellationNoticeBadge'

interface IDeletedParticipantRowProps {
  participant: DeletedParticipant
  /** Completa (quinceaños e invitado); `''` si no la tiene. */
  reference: string
  selected: boolean
  onSelectedChange: (selected: boolean) => void
  onRestore: () => void
}

/** Un eliminado: quién es, quién lo eliminó y cuándo, y cómo estaba. */
export function DeletedParticipantRow({
  participant: p,
  reference,
  selected,
  onSelectedChange,
  onRestore,
}: IDeletedParticipantRowProps) {
  const contact = [
    p.telefono,
    p.correo,
    p.documento && [p.tipo_doc, p.documento].filter(Boolean).join(' '),
    p.pases_asignados > 0 && countLabel(p.pases_asignados, 'pase extra', 'pases extra'),
  ].filter(Boolean)

  return (
    <li className={styles.row} aria-label={p.nombre_visible}>
      <Checkbox
        className={styles.rowCheckbox}
        aria-label={`Seleccionar a ${p.nombre_visible}`}
        checked={selected}
        onCheckedChange={onSelectedChange}
      />
      <div className={styles.rowBody}>
        <div className={styles.rowText}>
          <div className={styles.name}>{p.nombre_visible}</div>
          {contact.length > 0 && <div className={styles.sub}>{contact.join(' · ')}</div>}
          <div className={styles.sub}>{describeDeletion(p)}</div>
          <div className={styles.badges}>
            <ParticipantStatusBadge status={p.estado} size="sm" />
            <RevokedLinkBadge participant={p} />
            <AnonymizedBadge participant={p} />
            {p.mesa_anterior !== null && (
              <ToneBadge size="sm">Tenía la mesa {p.mesa_anterior}</ToneBadge>
            )}
            <CancellationNoticeBadge notice={p.aviso_cancelacion} />
            {reference && (
              <span className={styles.reference}>
                <ReferenceTag reference={reference} />
                <CopyReferenceButton reference={reference} />
              </span>
            )}
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          aria-label={`Restaurar a ${p.nombre_visible}`}
          onClick={onRestore}
        >
          <RotateCcw /> Restaurar
        </Button>
      </div>
    </li>
  )
}
