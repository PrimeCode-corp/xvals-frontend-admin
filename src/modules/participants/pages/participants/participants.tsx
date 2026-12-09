import { ChevronDown, FileSpreadsheet, FileUp, Loader2, UserPlus, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { toast } from 'sonner'

import { buildInvitationUrl } from '@/modules/invitation'
import { usePermissions } from '@/modules/security'
import { useAppSettings } from '@/modules/settings'
import { PageHeader } from '@/shared/components/page-header'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { copyToClipboard } from '@/shared/utils/clipboard'

import { PARTICIPANT_STATUS } from '../../constants/participants.status'
import { useExportParticipants } from '../../hooks/useExportParticipants'
import { useParticipants } from '../../hooks/useParticipants'
import { useRevertResponse } from '../../hooks/useRevertResponse'
import { useSendParticipantEmail } from '../../hooks/useSendParticipantEmail'
import { useSendParticipantWhatsApp } from '../../hooks/useSendParticipantWhatsApp'
import { useUpdateParticipant } from '../../hooks/useUpdateParticipant'
import {
  selectSetOnlyIncomplete,
  useParticipantsFiltersStore,
} from '../../stores/participants.store'
import type { EditableParticipantStatus, Participant } from '../../types/participants.schemas'
import { isNotEnrolledError, needsEnrollment } from '../../utils/enrollment'
import { hasMissingData, summarizeParticipants } from '../../utils/participants-stats'
import { CancelInvitationDialog } from './components/CancelInvitationDialog'
import { ClearResponseDialog } from './components/ClearResponseDialog'
import { CreateParticipantDialog } from './components/CreateParticipantDialog'
import { DeleteParticipantDialog } from './components/DeleteParticipantDialog'
import { DeleteParticipantsDialog } from './components/DeleteParticipantsDialog'
import { EditParticipantDialog } from './components/EditParticipantDialog'
import { EnrollParticipantDialog, type IEnrollTarget } from './components/EnrollParticipantDialog'
import { ImportParticipantsDialog } from './components/ImportParticipantsDialog'
import { InvitationPreviewDialog } from './components/InvitationPreviewDialog'
import { ParticipantsTable } from './components/ParticipantsTable'
import { ReactivateInvitationDialog } from './components/ReactivateInvitationDialog'
import {
  type IRequestMissingDataTarget,
  RequestMissingDataDialog,
} from './components/RequestMissingDataDialog'
import { ResponseHistoryDialog } from './components/ResponseHistoryDialog'
import { participantsStyles as styles } from './participants.styles'

export function ParticipantsPage() {
  const { data: participants = [], isPending, isFetching, refetch } = useParticipants()
  const update = useUpdateParticipant()
  const sendWhatsApp = useSendParticipantWhatsApp()
  const sendEmail = useSendParticipantEmail()
  const exportExcel = useExportParticipants()
  const setOnlyIncomplete = useParticipantsFiltersStore(selectSetOnlyIncomplete)
  // Cliente: solo lectura (sin escribir, enviar ni exportar)
  const { can } = usePermissions()
  const canWrite = can('participants.write')
  const canSend = can('deliveries.send')
  const canExport = can('participants.export')
  const { data: settings } = useAppSettings()
  const [searchParams, setSearchParams] = useSearchParams()

  // Enlace desde Ajustes (`?incompletos=1`): activa el filtro y limpia la URL
  useEffect(() => {
    if (searchParams.get('incompletos') !== '1') return
    setOnlyIncomplete(true)
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams, setOnlyIncomplete])

  const [createOpen, setCreateOpen] = useState(false)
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
  const [clearing, setClearing] = useState<Participant | null>(null)
  // Igual que la vista previa: el historial sigue al participante actualizado de la lista
  const [historyId, setHistoryId] = useState<number | null>(null)
  const historyParticipant = participants.find((p) => p.id === historyId) ?? null
  const revertResponse = useRevertResponse()
  const [cancelling, setCancelling] = useState<Participant | null>(null)
  const [reactivating, setReactivating] = useState<Participant | null>(null)
  const [enrolling, setEnrolling] = useState<IEnrollTarget | null>(null)

  const summary = summarizeParticipants(participants)

  const copyLink = async (p: Participant) => {
    const url = buildInvitationUrl(p)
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
          if (!isNotEnrolledError(error)) return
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

  const sendingWhatsAppId = sendWhatsApp.isPending ? (sendWhatsApp.variables?.id ?? null) : null
  const sendingEmailId = sendEmail.isPending ? (sendEmail.variables?.id ?? null) : null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Users}
        title="Participantes"
        description={
          canWrite
            ? 'Registra invitados, revisa sus confirmaciones y envíales la invitación por WhatsApp o correo.'
            : 'Revisa la lista de invitados, sus confirmaciones y el estado de sus invitaciones.'
        }
        actions={
          <>
            {canExport && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="outline"
                      disabled={exportExcel.isPending || participants.length === 0}
                    />
                  }
                >
                  {exportExcel.isPending ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <FileSpreadsheet />
                  )}
                  {exportExcel.isPending ? 'Generando…' : 'Exportar Excel'}
                  <ChevronDown />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => exportExcel.mutate(false)}>
                    Todos los participantes
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={!participants.some(hasMissingData)}
                    onClick={() => exportExcel.mutate(true)}
                  >
                    Solo con datos faltantes
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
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

      <ParticipantsTable
        participants={participants}
        counts={summary.counts}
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
        onRevertResponse={(p) => revertResponse.mutate(p)}
        onCancelInvitation={setCancelling}
        onReactivateInvitation={setReactivating}
        onShowHistory={(p) => setHistoryId(p.id)}
        onSendWhatsApp={(p) => sendWhatsApp.mutate(p)}
        onSendEmail={(p) => sendEmail.mutate(p)}
        sendingWhatsAppId={sendingWhatsAppId}
        sendingEmailId={sendingEmailId}
        canWrite={canWrite}
        canSend={canSend}
        quinceaneraName={settings?.nombre_quinceanera ?? null}
      />

      <CreateParticipantDialog open={createOpen} onOpenChange={setCreateOpen} />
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
      <ClearResponseDialog participant={clearing} onClose={() => setClearing(null)} />
      <ResponseHistoryDialog participant={historyParticipant} onClose={() => setHistoryId(null)} />
      <DeleteParticipantsDialog
        open={deleteSelectedOpen}
        ids={selectedIds}
        onClose={() => setDeleteSelectedOpen(false)}
        onDeleted={clearSelection}
        canSend={canSend}
      />
      <InvitationPreviewDialog
        participant={preview}
        onClose={() => setPreviewId(null)}
        onCopyLink={copyLink}
        onSendWhatsApp={(p) => sendWhatsApp.mutate(p)}
        onSendEmail={(p) => sendEmail.mutate(p)}
        sendingWhatsApp={preview !== null && sendingWhatsAppId === preview.id}
        sendingEmail={preview !== null && sendingEmailId === preview.id}
      />
    </section>
  )
}
