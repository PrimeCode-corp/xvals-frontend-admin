import type { EventId } from '@/modules/events'

/** Query key factory del módulo participants. */
export const participantsKeys = {
  all: ['participants'] as const,
  list: (eventId: EventId) => [...participantsKeys.all, 'list', eventId] as const,
  /** Bajo `all`: eliminar o restaurar refresca también los eliminados. */
  deleted: (eventId: EventId) => [...participantsKeys.all, 'deleted', eventId] as const,
  restore: () => [...participantsKeys.all, 'restore'] as const,
  create: () => [...participantsKeys.all, 'create'] as const,
  update: () => [...participantsKeys.all, 'update'] as const,
  saveCompanions: () => [...participantsKeys.all, 'save-companions'] as const,
  remove: () => [...participantsKeys.all, 'remove'] as const,
  removeMany: () => [...participantsKeys.all, 'remove-many'] as const,
  cancelInvitation: () => [...participantsKeys.all, 'cancel-invitation'] as const,
  reactivateInvitation: () => [...participantsKeys.all, 'reactivate-invitation'] as const,
  sendWhatsApp: () => [...participantsKeys.all, 'send-whatsapp'] as const,
  sendEmail: () => [...participantsKeys.all, 'send-email'] as const,
  /** Texto y enlace de la invitación a mano de un invitado. */
  manualInvitation: (eventId: EventId, id: number) =>
    [...participantsKeys.all, 'manual-invitation', eventId, id] as const,
  markManualInvitation: () => [...participantsKeys.all, 'mark-manual-invitation'] as const,
  exportExcel: () => [...participantsKeys.all, 'export-excel'] as const,
  /** Catálogo de columnas que el usuario puede exportar. */
  exportColumns: (eventId: EventId) =>
    [...participantsKeys.all, 'export-columns', eventId] as const,
  importExcel: () => [...participantsKeys.all, 'import-excel'] as const,
  /** Envío a varios por tandas. */
  sendBatch: () => [...participantsKeys.all, 'send-batch'] as const,
  /** Historial de respuestas de un invitado (bajo `all`: se refresca con la lista). */
  responses: (eventId: EventId, id: number) =>
    [...participantsKeys.all, 'responses', eventId, id] as const,
  clearResponse: () => [...participantsKeys.all, 'clear-response'] as const,
  revertResponse: () => [...participantsKeys.all, 'revert-response'] as const,
  restoreResponse: () => [...participantsKeys.all, 'restore-response'] as const,
  /** Qué pide el formulario de inscripción de un invitado. */
  enrollment: (eventId: EventId, id: number) =>
    [...participantsKeys.all, 'enrollment', eventId, id] as const,
  enroll: () => [...participantsKeys.all, 'enroll'] as const,
} as const
