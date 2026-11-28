/** Query key factory del módulo deliveries. */
export const deliveriesKeys = {
  all: ['deliveries'] as const,
  lists: () => [...deliveriesKeys.all, 'list'] as const,
  massSend: () => [...deliveriesKeys.all, 'mass-send'] as const,
} as const
