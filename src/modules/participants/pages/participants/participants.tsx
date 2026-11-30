import {
  Clock,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Send,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { buildInvitationUrl } from '@/modules/invitation'
import { PageHeader } from '@/shared/components/page-header'
import { StatCard } from '@/shared/components/stat-card'
import { Button } from '@/shared/components/ui/button'
import { copyToClipboard } from '@/shared/utils/clipboard'

import { PARTICIPANT_STATUS } from '../../constants/participants.status'
import { useExportParticipants } from '../../hooks/useExportParticipants'
import { useParticipants } from '../../hooks/useParticipants'
import { useSendParticipantEmail } from '../../hooks/useSendParticipantEmail'
import { useSendParticipantWhatsApp } from '../../hooks/useSendParticipantWhatsApp'
import { useUpdateParticipant } from '../../hooks/useUpdateParticipant'
import type { EditableParticipantStatus, Participant } from '../../types/participants.schemas'
import { summarizeParticipants } from '../../utils/participants-stats'
import { CreateParticipantDialog } from './components/CreateParticipantDialog'
import { DeleteParticipantDialog } from './components/DeleteParticipantDialog'
import { DeleteParticipantsDialog } from './components/DeleteParticipantsDialog'
import { EditParticipantDialog } from './components/EditParticipantDialog'
import { ImportParticipantsDialog } from './components/ImportParticipantsDialog'
import { InvitationPreviewDialog } from './components/InvitationPreviewDialog'
import { ParticipantsTable } from './components/ParticipantsTable'
import { participantsStyles as styles } from './participants.styles'

export function ParticipantsPage() {
  const { data: participants = [], isPending, isFetching, refetch } = useParticipants()
  const update = useUpdateParticipant()
  const sendWhatsApp = useSendParticipantWhatsApp()
  const sendEmail = useSendParticipantEmail()
  const exportExcel = useExportParticipants()

  const [createOpen, setCreateOpen] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set())
  const [deleteSelectedOpen, setDeleteSelectedOpen] = useState(false)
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

  const summary = summarizeParticipants(participants)

  const copyLink = async (p: Participant) => {
    const url = buildInvitationUrl(p.token)
    const copied = await copyToClipboard(url)
    toast.info(copied ? 'Enlace de invitación copiado' : url)
  }

  const changeStatus = (p: Participant, estado: EditableParticipantStatus) => {
    const payload = {
      estado,
      pases_confirmados: estado === 'confirmado' ? p.pases_confirmados || p.pases_asignados : 0,
    }
    update.mutate(
      { id: p.id, payload },
      {
        onSuccess: () =>
          toast.success(
            `${p.nombre_completo}: estado cambiado a "${PARTICIPANT_STATUS[estado].label}"`,
          ),
      },
    )
  }

  const sendingWhatsAppId = sendWhatsApp.isPending ? (sendWhatsApp.variables?.id ?? null) : null
  const sendingEmailId = sendEmail.isPending ? (sendEmail.variables?.id ?? null) : null

  return (
    <section className={styles.page}>
      <PageHeader
        icon={Users}
        title="Participantes"
        description="Registra invitados, revisa sus confirmaciones y envíales la invitación por WhatsApp o correo."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => exportExcel.mutate()}
              disabled={exportExcel.isPending || participants.length === 0}
            >
              {exportExcel.isPending ? <Loader2 className="animate-spin" /> : <FileSpreadsheet />}
              {exportExcel.isPending ? 'Generando…' : 'Exportar Excel'}
            </Button>
            <Button variant="outline" onClick={() => setImportOpen(true)}>
              <FileUp /> Importar Excel
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <UserPlus /> Nuevo participante
            </Button>
          </>
        }
      />

      <div className={styles.stats}>
        <StatCard
          icon={Users}
          label="Participantes"
          value={summary.total}
          hint={`${summary.totalPasses} pases asignados`}
          tone="primary"
        />
        <StatCard
          icon={UserCheck}
          label="Confirmados"
          value={summary.counts.confirmado}
          hint={`${summary.confirmedPasses} pases confirmados`}
          tone="success"
        />
        <StatCard
          icon={Clock}
          label="Pendientes"
          value={summary.counts.pendiente}
          hint="Por confirmar o responder"
          tone="warning"
        />
        <StatCard
          icon={Send}
          label="Invitaciones enviadas"
          value={summary.sentWhatsApp}
          hint={`WhatsApp · ${summary.sentEmail} por correo`}
          tone="whatsapp"
        />
      </div>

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
        onPreview={(p) => setPreviewId(p.id)}
        onEdit={setEditing}
        onDelete={setDeleting}
        onCopyLink={copyLink}
        onChangeStatus={changeStatus}
        onSendWhatsApp={(p) => sendWhatsApp.mutate(p)}
        onSendEmail={(p) => sendEmail.mutate(p)}
        sendingWhatsAppId={sendingWhatsAppId}
        sendingEmailId={sendingEmailId}
      />

      <CreateParticipantDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ImportParticipantsDialog open={importOpen} onOpenChange={setImportOpen} />
      <EditParticipantDialog participant={editing} onClose={() => setEditing(null)} />
      <DeleteParticipantDialog participant={deleting} onClose={() => setDeleting(null)} />
      <DeleteParticipantsDialog
        open={deleteSelectedOpen}
        ids={selectedIds}
        onClose={() => setDeleteSelectedOpen(false)}
        onDeleted={clearSelection}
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
