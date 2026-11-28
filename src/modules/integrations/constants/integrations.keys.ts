/** Query key factory del módulo integrations. */
export const integrationsKeys = {
  all: ['integrations'] as const,
  waba: () => [...integrationsKeys.all, 'waba'] as const,
  wabaConfig: () => [...integrationsKeys.waba(), 'config'] as const,
  wabaSave: () => [...integrationsKeys.waba(), 'save'] as const,
  wabaTest: () => [...integrationsKeys.waba(), 'test'] as const,
  mailtrap: () => [...integrationsKeys.all, 'mailtrap'] as const,
  mailtrapConfig: () => [...integrationsKeys.mailtrap(), 'config'] as const,
  mailtrapSave: () => [...integrationsKeys.mailtrap(), 'save'] as const,
  mailtrapDelete: () => [...integrationsKeys.mailtrap(), 'delete'] as const,
  mailtrapTest: () => [...integrationsKeys.mailtrap(), 'test'] as const,
} as const
