/** Query key factory del módulo participants. */
export const participantsKeys = {
  all: ['participants'] as const,
  lists: () => [...participantsKeys.all, 'list'] as const,
  create: () => [...participantsKeys.all, 'create'] as const,
  update: () => [...participantsKeys.all, 'update'] as const,
  remove: () => [...participantsKeys.all, 'remove'] as const,
  removeMany: () => [...participantsKeys.all, 'remove-many'] as const,
  sendWhatsApp: () => [...participantsKeys.all, 'send-whatsapp'] as const,
  sendEmail: () => [...participantsKeys.all, 'send-email'] as const,
  exportExcel: () => [...participantsKeys.all, 'export-excel'] as const,
  importExcel: () => [...participantsKeys.all, 'import-excel'] as const,
  requestMissingData: () => [...participantsKeys.all, 'request-missing-data'] as const,
} as const
