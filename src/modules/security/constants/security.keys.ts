/** Query key factory del módulo security. */
export const securityKeys = {
  all: ['security'] as const,
  account: () => [...securityKeys.all, 'account'] as const,
  sessions: () => [...securityKeys.all, 'sessions'] as const,
  updateAccount: () => [...securityKeys.all, 'update-account'] as const,
  changePassword: () => [...securityKeys.all, 'change-password'] as const,
  requestTwoFactor: () => [...securityKeys.all, '2fa', 'request'] as const,
  confirmTwoFactor: () => [...securityKeys.all, '2fa', 'confirm'] as const,
  disableTwoFactor: () => [...securityKeys.all, '2fa', 'disable'] as const,
  closeSession: () => [...securityKeys.all, 'close-session'] as const,
  closeOtherSessions: () => [...securityKeys.all, 'close-other-sessions'] as const,
  users: () => [...securityKeys.all, 'users'] as const,
  createUser: () => [...securityKeys.all, 'users', 'create'] as const,
  updateUser: () => [...securityKeys.all, 'users', 'update'] as const,
  resendInvitation: () => [...securityKeys.all, 'users', 'resend-invitation'] as const,
  closeUserSessions: () => [...securityKeys.all, 'users', 'close-sessions'] as const,
} as const
