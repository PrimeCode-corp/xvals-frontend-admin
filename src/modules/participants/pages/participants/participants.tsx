import { CalendarX, FileSpreadsheet, FileUp, Trash2, UserPlus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { toast } from 'sonner'

import {
  LinksUnavailableNotice,
  useEventHref,
  useEventPermissions,
  useGuestLinkBlockedReason,
  useLinksUnavailableReason,
} from '@/modules/events'
import { useAppSettings, useResponseDeadline } from '@/modules/settings'
import { Callout } from '@/shared/components/callout'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/components/ui/button'
import { copyToClipboard } from '@/shared/utils/clipboard'

import { PARTICIPANTS_ROUTES } from '../../constants/participants.routes'
import { PARTICIPANT_STATUS } from '../../constants/participants.status'
import { useParticipants } from '../../hooks/useParticipants'
import { useRevertResponse } from '../../hooks/useRevertResponse'
import { useSendParticipantEmail } from '../../hooks/useSendParticipantEmail'
import { useUpdateParticipant } from '../../hooks/useUpdateParticipant'
import {
  selectSetOnlyIncomplete,
  useParticipantsFiltersStore,
} from '../../stores/participants.store'
import type { EditableParticipantStatus, Participant } from '../../types/participants.schemas'
import { countErasableCompanions } from '../../utils/companions'
import { isNotEnrolledError, needsEnrollment } from '../../utils/enrollment'
import { hasMissingData, summarizeParticipants } from '../../utils/participants-stats'
import { CancelInvitationDialog } from './components/CancelInvitationDialog'
import { ClearResponseDialog } from './components/ClearResponseDialog'
import { CompanionsDialog } from './components/CompanionsDialog'
import { CreateParticipantDialog } from './components/CreateParticipantDialog'
import { DeleteParticipantDialog } from './components/DeleteParticipantDialog'
import { DeleteParticipantsDialog } from './components/DeleteParticipantsDialog'
import { EditParticipantDialog } from './components/EditParticipantDialog'
import { EnrollParticipantDialog, type IEnrollTarget } from './components/EnrollParticipantDialog'
import { ExportParticipantsDialog } from './components/ExportParticipantsDialog'
import { ImportParticipantsDialog } from './components/ImportParticipantsDialog'
import { InvitationPreviewDialog } from './components/InvitationPreviewDialog'
import { ManualInvitationDialog } from './components/ManualInvitationDialog'
import { ParticipantsTable } from './components/ParticipantsTable'
import { ReactivateInvitationDialog } from './components/ReactivateInvitationDialog'
import {
  type IRequestMissingDataTarget,
  RequestMissingDataDialog,
} from './components/RequestMissingDataDialog'
import { ResponseHistoryDialog } from './components/ResponseHistoryDialog'
import { RevertResponseDialog } from './components/RevertResponseDialog'
import { participantsStyles as styles } from './participants.styles'

export function ParticipantsPage() {
  const { data: participants = [], isPending, isFetching, refetch } = useParticipants()
  const update = useUpdateParticipant()
  const sendEmail = useSendParticipantEmail()
  const setOnlyIncomplete = useParticipantsFiltersStore(selectSetOnlyIncomplete)
  // Cliente: solo lectura (sin escribir, enviar ni exportar)
  const { can } = useEventPermissions()
  const canWrite = can('participants.write')
  const canSend = can('deliveries.send')
  const canInviteManually = can('invitations.manual')
  const canExport = can('participants.export')
  const canRestore = can('participants.restore')
  const href = useEventHref()
  const unavailableReason = useLinksUnavailableReason()
  const linkBlockedReason = useGuestLinkBlockedReason()
  const { data: settings } = useAppSettings()
  const deadline = useResponseDeadline()
  const [searchParams, setSearchParams] = useSearchParams()

  // Enlace desde Ajustes (`?incompletos=1`): activa el filtro y limpia la URL
  useEffect(() => {
    if (searchParams.get('incompletos') !== '1') return
    setOnlyIncomplete(true)
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams, setOnlyIncomplete])

  const [createOpen, setCreateOpen] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())
  const [deleteSelectedOpen, setDeleteSelectedOpen] = useState(false)
  const [requestTarget, setRequestTarget] = useState<IRequestMissingDataTarget | null>(null)
  // Solo cuenta lo que sigue en la lista (p. ej. tras eliminar o refrescar)
  const selectedIds = participants.filter((p) => selected.has(p.id)).map((p) => p.id)

  const changeSelection = (ids: number[], checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })
  const clearSelection = () => setSelected(new Set())
  const [editing, setEditing] = useState<Participant | null>(null)
  const [deleting, setDeleting] = useState<Participant | null>(null)
  // Se guarda el id: la vista previa muestra siempre los datos más recientes de la lista.
  const [previewId, setPreviewId] = useState<number | null>(null)
  const preview = participants.find((p) => p.id === previewId) ?? null
  const [invitingManually, setInvitingManually] = useState<Participant | null>(null)
  const [clearing, setClearing] = useState<Participant | null>(null)
  // Igual que la vista previa: el historial sigue al participante actualizado de la lista
  const [historyId, setHistoryId] = useState<number | null>(null)
  const historyParticipant = participants.find((p) => p.id === historyId) ?? null
  const revertResponse = useRevertResponse()
  const [reverting, setReverting] = useState<Participant | null>(null)
  // También sigue a la lista: si otra persona cambia a los acompañantes, se puede actualizar
  const [companionsId, setCompanionsId] = useState<number | null>(null)
  const companionsOf = participants.find((p) => p.id === companionsId) ?? null
  const [cancelling, setCancelling] = useState<Participant | null>(null)
  const [reactivating, setReactivating] = useState<Participant | null>(null)
  const [enrolling, setEnrolling] = useState<IEnrollTarget | null>(null)

  const summary = summarizeParticipants(participants)

  const copyLink = async (p: Participant) => {
    const url = p.enlace_invitacion
    const copied = await copyToClipboard(url)
    toast.info(copied ? 'Enlace de invitación copiado' : url)
  }

  const changeStatus = (p: Participant, estado: EditableParticipantStatus) => {
    // Sin inscripción no se confirma: primero se registran sus datos
    if (estado === 'confirmado' && needsEnrollment(p)) {
      setEnrolling({ participant: p, toConfirm: true })
      return
    }
    const payload = {
      estado,
      pases_confirmados: estado === 'confirmado' ? p.pases_confirmados || p.pases_totales : 0,
    }
    update.mutate(
      { id: p.id, payload },
      {
        onSuccess: () =>
          toast.success(
            `${p.nombre_visible}: estado cambiado a "${PARTICIPANT_STATUS[estado].label}"`,
          ),
        // La lista estaba desactualizada: el backend exige la inscripción
        onError: (error) => {
          // Con los datos retirados no se inscribe: queda el motivo del backend en el toast
          if (!isNotEnrolledError(error) || p.anonimizado) return
          setEnrolling({ participant: p, toConfirm: true })
          void refetch()
        },
      },
    )
  }

  /** Con selección: los seleccionados que tienen datos faltantes. Sin selección: todos. */
  const requestMissingData = () => {
    const incomplete = participants.filter(hasMissingData)
    if (selectedIds.length > 0) {
      const ids = incomplete.filter((p) => selected.has(p.id)).map((p) => p.id)
      setRequestTarget({ ids, count: ids.length })
    } else {
      setRequestTarget({ count: incomplete.length })
    }
  }

  const sendingEmailId = sendEmail.isPending ? (sendEmail.variables?.id ?? null) : null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Users}
        title="Participantes"
        description={
          canWrite && canSend
            ? 'Registra invitados, revisa sus confirmaciones y envíales la invitación por correo.'
            : canWrite
              ? 'Registra invitados y revisa sus confirmaciones y el estado de sus invitaciones.'
              : 'Revisa la lista de invitados, sus confirmaciones y el estado de sus invitaciones.'
        }
        actions={
          <>
            {canRestore && (
              <Button
                variant="outline"
                nativeButton={false}
                render={<Link to={href(PARTICIPANTS_ROUTES.DELETED)} />}
              >
                <Trash2 /> Eliminados
              </Button>
            )}
            {canExport && (
              <Button
                variant="outline"
                disabled={participants.length === 0}
                onClick={() => setExportOpen(true)}
              >
                <FileSpreadsheet /> Exportar Excel
              </Button>
            )}
            {canWrite && (
              <>
                <Button variant="outline" onClick={() => setImportOpen(true)}>
                  <FileUp /> Importar Excel
                </Button>
                <Button onClick={() => setCreateOpen(true)}>
                  <UserPlus /> Nuevo participante
                </Button>
              </>
            )}
          </>
        }
      />

      {(canSend || canInviteManually) && <LinksUnavailableNotice />}

      {/* Informativo: el plazo solo cierra el enlace público, no limita nada del panel */}
      {deadline.closed && (
        <Callout
          tone="info"
          icon={CalendarX}
          title={`Las respuestas de los invitados cerraron el ${deadline.date} (${deadline.zone}).`}
        >
          Ya no pueden responder desde su enlace. Puedes seguir inscribiendo y cambiando estados
          desde aquí.
        </Callout>
      )}

      <ParticipantsTable
        participants={participants}
        counts={summary.counts}
        passCounts={summary.passCounts}
        isLoading={isPending}
        isFetching={isFetching}
        onRefresh={() => void refetch()}
        selectedIds={new Set(selectedIds)}
        onSelectionChange={changeSelection}
        onClearSelection={clearSelection}
        onDeleteSelected={() => setDeleteSelectedOpen(true)}
        onCreate={() => setCreateOpen(true)}
        onRequestMissingData={requestMissingData}
        onRequestData={(p) => setRequestTarget({ ids: [p.id], count: 1 })}
        onPreview={(p) => setPreviewId(p.id)}
        onEdit={setEditing}
        onDelete={setDeleting}
        onCopyLink={copyLink}
        onChangeStatus={changeStatus}
        onEnroll={(p) => setEnrolling({ participant: p })}
        onClearResponse={setClearing}
        onRevertResponse={(p) =>
          countErasableCompanions(p) > 0 ? setReverting(p) : revertResponse.mutate(p)
        }
        onEditCompanions={(p) => setCompanionsId(p.id)}
        onCancelInvitation={setCancelling}
        onReactivateInvitation={setReactivating}
        onShowHistory={(p) => setHistoryId(p.id)}
        onSendEmail={(p) => sendEmail.mutate(p)}
        sendingEmailId={sendingEmailId}
        onInviteManually={setInvitingManually}
        canInviteManually={canInviteManually}
        unavailableReason={unavailableReason}
        linkBlockedReason={linkBlockedReason}
        canWrite={canWrite}
        canSend={canSend}
        quinceaneraName={settings?.nombre_quinceanera ?? null}
      />

      <CreateParticipantDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ExportParticipantsDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        participants={participants}
        counts={summary.counts}
      />
      <ImportParticipantsDialog open={importOpen} onOpenChange={setImportOpen} />
      <RequestMissingDataDialog target={requestTarget} onClose={() => setRequestTarget(null)} />
      <EditParticipantDialog
        participant={editing}
        onClose={() => setEditing(null)}
        canSend={canSend}
      />
      <DeleteParticipantDialog
        participant={deleting}
        onClose={() => setDeleting(null)}
        canSend={canSend}
      />
      <CancelInvitationDialog
        participant={cancelling}
        onClose={() => setCancelling(null)}
        canSend={canSend}
      />
      <ReactivateInvitationDialog
        participant={reactivating}
        onClose={() => setReactivating(null)}
      />
      <EnrollParticipantDialog
        target={enrolling}
        onClose={() => setEnrolling(null)}
        canSend={canSend}
      />
      <CompanionsDialog participant={companionsOf} onClose={() => setCompanionsId(null)} />
      <RevertResponseDialog
        participant={reverting}
        onClose={() => setReverting(null)}
        onConfirm={(p) => revertResponse.mutate(p)}
      />
      <ClearResponseDialog participant={clearing} onClose={() => setClearing(null)} />
      <ResponseHistoryDialog participant={historyParticipant} onClose={() => setHistoryId(null)} />
      <DeleteParticipantsDialog
        open={deleteSelectedOpen}
        ids={selectedIds}
        onClose={() => setDeleteSelectedOpen(false)}
        onDeleted={clearSelection}
        // A quienes se les retiraron los datos no hay cómo avisarles
        canSend={canSend && participants.some((p) => selected.has(p.id) && !p.anonimizado)}
      />
      <ManualInvitationDialog
        participant={invitingManually}
        onClose={() => setInvitingManually(null)}
      />
      <InvitationPreviewDialog
        participant={preview}
        onClose={() => setPreviewId(null)}
        onCopyLink={copyLink}
        onSendEmail={(p) => sendEmail.mutate(p)}
        sendingEmail={preview !== null && sendingEmailId === preview.id}
      />
    </section>
  )
}
