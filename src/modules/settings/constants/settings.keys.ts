/** Query key factory del módulo settings. */
export const settingsKeys = {
  all: ['settings'] as const,
  detail: () => [...settingsKeys.all, 'detail'] as const,
  update: () => [...settingsKeys.all, 'update'] as const,
} as const
