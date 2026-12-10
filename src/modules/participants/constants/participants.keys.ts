/** Query key factory del módulo participants. */
export const participantsKeys = {
  all: ['participants'] as const,
  lists: () => [...participantsKeys.all, 'list'] as const,
  create: () => [...participantsKeys.all, 'create'] as const,
  update: () => [...participantsKeys.all, 'update'] as const,
  remove: () => [...participantsKeys.all, 'remove'] as const,
  removeMany: () => [...participantsKeys.all, 'remove-many'] as const,
  cancelInvitation: () => [...participantsKeys.all, 'cancel-invitation'] as const,
  reactivateInvitation: () => [...participantsKeys.all, 'reactivate-invitation'] as const,
  sendWhatsApp: () => [...participantsKeys.all, 'send-whatsapp'] as const,
  sendEmail: () => [...participantsKeys.all, 'send-email'] as const,
  exportExcel: () => [...participantsKeys.all, 'export-excel'] as const,
  /** Catálogo de columnas que el usuario puede exportar. */
  exportColumns: () => [...participantsKeys.all, 'export-columns'] as const,
  importExcel: () => [...participantsKeys.all, 'import-excel'] as const,
  requestMissingData: () => [...participantsKeys.all, 'request-missing-data'] as const,
  /** Historial de respuestas de un invitado (bajo `all`: se refresca con la lista). */
  responses: (id: number) => [...participantsKeys.all, 'responses', id] as const,
  clearResponse: () => [...participantsKeys.all, 'clear-response'] as const,
  revertResponse: () => [...participantsKeys.all, 'revert-response'] as const,
  restoreResponse: () => [...participantsKeys.all, 'restore-response'] as const,
  /** Qué pide el formulario de inscripción de un invitado. */
  enrollment: (id: number) => [...participantsKeys.all, 'enrollment', id] as const,
  enroll: () => [...participantsKeys.all, 'enroll'] as const,
} as const
