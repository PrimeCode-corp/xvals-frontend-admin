/** Query key factory del módulo invitation. */
export const invitationKeys = {
  all: ['invitation'] as const,
  detail: (token: string) => [...invitationKeys.all, 'detail', token] as const,
  respond: () => [...invitationKeys.all, 'respond'] as const,
} as const
