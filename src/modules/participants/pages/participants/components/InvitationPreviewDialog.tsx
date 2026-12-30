import {
  ExternalLink,
  Eye,
  Link,
  Lock,
  Mail,
  MessageCircle,
  Smartphone,
  Ticket,
} from 'lucide-react'
import { useState } from 'react'

import { DEFAULT_WABA_TEMPLATE, useWabaConfig } from '@/modules/integrations'
import { usePermissions } from '@/modules/security'
import {
  formatFieldNames,
  useEventInfo,
  useParticipantFields,
  useResponseFields,
} from '@/modules/settings'
import { Callout } from '@/shared/components/callout'
import { SegmentedControl } from '@/shared/components/segmented-control'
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
import { INVITATION_HEADER_IMAGE_URL } from '@/shared/constants/brand'
import { eventTitle } from '@/shared/utils/event-info'
import { formatDateTime } from '@/shared/utils/format-date'

import { ParticipantStatusBadge } from '../../../components/ParticipantStatusBadge'
import type { Participant } from '../../../types/participants.schemas'
import { BLOCKED_INVITATION_HINT } from '../../../utils/blocked-invitation'
import { confirmedPasses } from '../../../utils/participants-stats'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

type PreviewMode = 'whatsapp' | 'datos'

const PREVIEW_MODES = [
  { value: 'whatsapp', label: 'Mensaje de WhatsApp', icon: MessageCircle },
  { value: 'datos', label: 'Confirmación y datos', icon: Ticket },
] satisfies { value: PreviewMode; label: string; icon: typeof MessageCircle }[]

interface IInvitationPreviewDialogProps {
  participant: Participant | null
  onClose: () => void
  onCopyLink: (participant: Participant) => void
  onSendWhatsApp: (participant: Participant) => void
  onSendEmail: (participant: Participant) => void
  sendingWhatsApp: boolean
  sendingEmail: boolean
}

/** Vista previa del mensaje de WhatsApp y de los datos de confirmación del invitado. */
export function InvitationPreviewDialog({
  participant,
  onClose,
  onCopyLink,
  onSendWhatsApp,
  onSendEmail,
  sendingWhatsApp,
  sendingEmail,
}: IInvitationPreviewDialogProps) {
  const [mode, setMode] = useState<PreviewMode>('whatsapp')

  return (
    <Dialog
      open={participant !== null}
      onOpenChange={(open) => {
        if (open) return
        onClose()
        setMode('whatsapp')
      }}
    >
      <DialogContent className={styles.dialogLarge}>
        {participant && (
          <>
            <DialogHeading
              icon={Eye}
              title="Vista previa de la invitación"
              description={participant.nombre_visible}
            />

            <div className={styles.previewTabs}>
              <SegmentedControl
                ariaLabel="Tipo de vista previa"
                value={mode}
                onChange={setMode}
                options={PREVIEW_MODES}
              />
            </div>

            {mode === 'whatsapp' ? (
              <WhatsAppPreview participant={participant} />
            ) : (
              <ConfirmationDetails participant={participant} onCopyLink={onCopyLink} />
            )}

            {participant.invitacion_bloqueada && (
              <div className={styles.message}>
                <Callout tone="warning" icon={Lock} title={BLOCKED_INVITATION_HINT}>
                  Le faltan datos ({formatFieldNames(participant.datos_faltantes)}): su enlace
                  muestra que la invitación aún no está lista y no se le envían invitaciones.
                  Complétalos o usa "Pedir datos faltantes".
                </Callout>
              </div>
            )}

            {/* Cancelada: no se envía */}
            {participant.estado !== 'cancelado' && (
              <DialogFooter className={styles.dialogFooter}>
                <Button
                  variant="outline"
                  disabled={participant.invitacion_bloqueada || !participant.correo || sendingEmail}
                  title={
                    participant.correo ? `Enviar a ${participant.correo}` : 'Sin correo registrado'
                  }
                  onClick={() => onSendEmail(participant)}
                >
                  {sendingEmail ? <Spinner /> : <Mail />} Enviar por correo
                </Button>
                <Button
                  variant="whatsapp"
                  disabled={
                    participant.invitacion_bloqueada || !participant.telefono || sendingWhatsApp
                  }
                  onClick={() => onSendWhatsApp(participant)}
                >
                  {sendingWhatsApp ? <Spinner /> : <MessageCircle />} Enviar por WhatsApp
                </Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Plantilla de Meta configurada. Solo para quien puede leer las credenciales de integraciones. */
function ActiveTemplateNote() {
  const { data: wabaConfig } = useWabaConfig()
  const templateName = wabaConfig?.template_name || DEFAULT_WABA_TEMPLATE.TEMPLATE_NAME
  const languageCode = wabaConfig?.language_code || DEFAULT_WABA_TEMPLATE.LANGUAGE_CODE

  return (
    <div className={styles.previewNote}>
      <Callout tone="info" title="Plantilla activa">
        <code>{templateName}</code> ({languageCode}) con imagen de cabecera y 4 variables:
        quinceañera, invitado, pases y enlace.
      </Callout>
    </div>
  )
}

function WhatsAppPreview({ participant }: { participant: Participant }) {
  const { can } = usePermissions()
  const title = eventTitle(useEventInfo().firstName)

  return (
    <>
      <div className={styles.waPreview}>
        <div className={styles.waHeader}>
          <span className={styles.waAvatar}>XV</span>
          <div>
            <strong className={styles.waHeaderName}>{title} · Invitación oficial</strong>
            <small className={styles.waHeaderSub}>Cuenta comercial</small>
          </div>
        </div>
        <div className={styles.waBody}>
          <div className={styles.waBubble}>
            <img
              src={INVITATION_HEADER_IMAGE_URL}
              alt="Imagen de la invitación"
              className={styles.waImage}
            />
            <div className={styles.waText}>
              <strong>Invitación oficial — {title}</strong>
              <span>
                Hola <strong>{participant.nombre_completo || 'querido(a) invitado(a)'}</strong>,
                estás cordialmente invitado(a) a celebrar este momento especial.
              </span>
              <span>
                Pases: <strong>{participant.pases_totales}</strong>
              </span>
              <span>
                Confirma aquí:
                <br />
                <code className={styles.waCode}>{participant.enlace_invitacion}</code>
              </span>
            </div>
            <div className={styles.waTime}>12:00</div>
          </div>
        </div>
      </div>
      {can('integrations.manage') && <ActiveTemplateNote />}
    </>
  )
}

interface IConfirmationDetailsProps {
  participant: Participant
  onCopyLink: (participant: Participant) => void
}

function ConfirmationDetails({ participant, onCopyLink }: IConfirmationDetailsProps) {
  const url = participant.enlace_invitacion
  const fields = useParticipantFields()
  // Preguntas de confirmación inactivas: no se muestran
  const questions = useResponseFields()

  return (
    <>
      <div className={styles.detailGrid}>
        <div className={styles.detailItem}>
          <span className={styles.detailLabel}>Estado</span>
          <span className={styles.detailValue}>
            <ParticipantStatusBadge status={participant.estado} />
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

      {/* El enlace de una invitación cancelada no abre */}
      {participant.estado !== 'cancelado' && (
        <div className={styles.previewLinks}>
          <Button variant="outline" size="sm" onClick={() => onCopyLink(participant)}>
            <Link /> Copiar enlace
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<a href={url} target="_blank" rel="noreferrer" />}
          >
            <ExternalLink /> Abrir página del invitado
          </Button>
        </div>
      )}
    </>
  )
}
