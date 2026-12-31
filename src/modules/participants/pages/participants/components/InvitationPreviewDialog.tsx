import { ExternalLink, Eye, Link, Lock, Mail, MessageCircle, Smartphone } from 'lucide-react'

import {
  LinksUnavailableNotice,
  useGuestLinkBlockedReason,
  useLinksUnavailableReason,
} from '@/modules/events'
import { formatFieldNames, useParticipantFields, useResponseFields } from '@/modules/settings'
import { Callout } from '@/shared/components/callout'
import { ToneBadge } from '@/shared/components/tone-badge'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { Spinner } from '@/shared/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { formatDateTime } from '@/shared/utils/format-date'

import { ParticipantStatusBadge } from '../../../components/ParticipantStatusBadge'
import { RevokedLinkBadge } from '../../../components/RevokedLinkBadge'
import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { isInvitationClosed } from '../../../utils/invitation-link'
import { confirmedPasses } from '../../../utils/participants-stats'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

interface IInvitationPreviewDialogProps {
  participant: Participant | null
  onClose: () => void
  onCopyLink: (participant: Participant) => void
  onSendEmail: (participant: Participant) => void
  sendingEmail: boolean
}

/** Datos de confirmación del invitado, su enlace y el envío de la invitación por correo. */
export function InvitationPreviewDialog({
  participant,
  onClose,
  onCopyLink,
  onSendEmail,
  sendingEmail,
}: IInvitationPreviewDialogProps) {
  const unavailableReason = useLinksUnavailableReason()

  return (
    <Dialog open={participant !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={styles.dialogLarge}>
        {participant && (
          <>
            <DialogHeading
              icon={Eye}
              title="Detalle de la invitación"
              description={participant.nombre_visible}
            />

            <ConfirmationDetails participant={participant} onCopyLink={onCopyLink} />

            {participant.invitacion_bloqueada && (
              <div className={styles.message}>
                <Callout tone="warning" icon={Lock} title={BLOCKED_INVITATION_HINT}>
                  Le faltan datos ({formatFieldNames(participant.datos_faltantes)}): su enlace
                  muestra que la invitación aún no está lista y no se le envían invitaciones.
                  Complétalos o usa "Pedir datos faltantes".
                </Callout>
              </div>
            )}

            {unavailableReason && !isInvitationClosed(participant) && (
              <div className={styles.message}>
                <LinksUnavailableNotice />
              </div>
            )}

            {/* Cancelada o anulada: no se envía */}
            {!isInvitationClosed(participant) && (
              <DialogFooter className={styles.dialogFooter}>
                <Button
                  disabled={
                    unavailableReason !== null ||
                    participant.invitacion_bloqueada ||
                    !participant.correo ||
                    sendingEmail
                  }
                  title={
                    participant.correo ? `Enviar a ${participant.correo}` : 'Sin correo registrado'
                  }
                  onClick={() => onSendEmail(participant)}
                >
                  {sendingEmail ? <Spinner /> : <Mail />} Enviar por correo
                </Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IConfirmationDetailsProps {
  participant: Participant
  onCopyLink: (participant: Participant) => void
}

function ConfirmationDetails({ participant, onCopyLink }: IConfirmationDetailsProps) {
  const url = participant.enlace_invitacion
  const linkBlockedReason = useGuestLinkBlockedReason()
  const linkBlocked = linkBlockedReason !== null
  const fields = useParticipantFields()
  // Preguntas de confirmación inactivas: no se muestran
  const questions = useResponseFields()

  return (
    <>
      <div className={styles.detailGrid}>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Estado</span>
          <span className={styles.detailValue}>
            <span className={styles.detailBadges}>
              <ParticipantStatusBadge status={participant.estado} />
              <RevokedLinkBadge participant={participant} />
            </span>
          </span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Pases</span>
          <span className={styles.detailValue}>
            {confirmedPasses(participant)} confirmados de {participant.pases_totales} (1 +{' '}
            {participant.pases_asignados} extra)
          </span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>
            <Smartphone /> Teléfono
          </span>
          <span className={styles.detailValue}>{participant.telefono || '—'}</span>
        </div>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Respondió</span>
          <span className={styles.detailValue}>
            {participant.respondido_en
              ? formatDateTime(participant.respondido_en)
              : 'Aún no responde'}
          </span>
        </div>
        {questions.alergias.active && (
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Restricciones / necesidades</span>
            <span className={styles.detailValue}>
              {participant.restricciones_alimentarias || '—'}
            </span>
          </div>
        )}
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Consentimiento Ley 29733</span>
          <span className={styles.detailValue}>
            {participant.consentimiento
              ? `Sí · ${formatDateTime(participant.consentimiento_en)}`
              : 'No registrado'}
          </span>
        </div>
      </div>

      {questions.mensaje.active && participant.mensaje_para_quinceanera && (
        <div className={styles.message}>
          <Callout tone="info" icon={MessageCircle} title="Mensaje para la quinceañera">
            {participant.mensaje_para_quinceanera}
          </Callout>
        </div>
      )}

      <h4 className={styles.sectionLabel}>Asistentes registrados</h4>
      {participant.pases?.length ? (
        <div className={styles.miniTable}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pase</TableHead>
                <TableHead>Nombre</TableHead>
                {fields.dni.active && <TableHead>DNI</TableHead>}
                <TableHead>Nacimiento</TableHead>
                <TableHead>Edad</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {participant.pases.map((pase) => (
                <TableRow key={pase.numero}>
                  <TableCell>
                    #{pase.numero}{' '}
                    {pase.es_titular && (
                      <ToneBadge tone="primary" size="sm">
                        Titular
                      </ToneBadge>
                    )}
                  </TableCell>
                  <TableCell className={styles.title}>
                    {pase.nombre_completo || <span className={styles.muted}>Sin nombre</span>}
                  </TableCell>
                  {fields.dni.active && (
                    <TableCell className={styles.mono}>{pase.dni || '—'}</TableCell>
                  )}
                  <TableCell>{pase.fecha_nacimiento || '—'}</TableCell>
                  <TableCell>{pase.edad ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <p className={styles.muted}>El invitado aún no completó el formulario de confirmación.</p>
      )}

      {/* El enlace de una invitación cancelada o anulada no abre */}
      {!isInvitationClosed(participant) && (
        <div className={styles.previewLinks}>
          <Button
            variant="outline"
            size="sm"
            disabled={linkBlocked}
            title={linkBlockedReason ?? undefined}
            onClick={() => onCopyLink(participant)}
          >
            <Link /> Copiar enlace
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={linkBlocked}
            title={linkBlockedReason ?? undefined}
            // Un enlace no se puede deshabilitar: bloqueado, es un botón
            {...(!linkBlocked && {
              nativeButton: false,
              render: <a href={url} target="_blank" rel="noreferrer" />,
            })}
          >
            <ExternalLink /> Abrir página del invitado
          </Button>
        </div>
      )}
    </>
  )
}
