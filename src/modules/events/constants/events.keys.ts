/** Query key factory del módulo events. */
export const eventsKeys = {
  all: ['events'] as const,
  lists: () => [...eventsKeys.all, 'list'] as const,
  detail: (id: number | null) => [...eventsKeys.all, 'detail', id] as const,
  credential: (id: number) => [...eventsKeys.all, 'credential', id] as const,
  deleted: () => [...eventsKeys.all, 'deleted'] as const,
  create: () => [...eventsKeys.all, 'create'] as const,
  update: () => [...eventsKeys.all, 'update'] as const,
  unlink: () => [...eventsKeys.all, 'unlink'] as const,
  unlinkRequest: () => [...eventsKeys.all, 'unlink-request'] as const,
  remove: () => [...eventsKeys.all, 'remove'] as const,
  restore: () => [...eventsKeys.all, 'restore'] as const,
  changeWebInvitation: () => [...eventsKeys.all, 'change-web-invitation'] as const,
  issueCredential: () => [...eventsKeys.all, 'issue-credential'] as const,
  revokeCredential: () => [...eventsKeys.all, 'revoke-credential'] as const,
} as const
