/** Query key factory del módulo auth. Úsalo para queryKey/mutationKey e invalidaciones. */
export const authKeys = {
  all: ['auth'] as const,
  login: () => [...authKeys.all, 'login'] as const,
  logout: () => [...authKeys.all, 'logout'] as const,
  me: () => [...authKeys.all, 'me'] as const,
  twoFactor: () => [...authKeys.all, '2fa'] as const,
  verifyTwoFactor: () => [...authKeys.twoFactor(), 'verify'] as const,
  resendTwoFactor: () => [...authKeys.twoFactor(), 'resend'] as const,
  password: () => [...authKeys.all, 'password'] as const,
  forgotPassword: () => [...authKeys.password(), 'forgot'] as const,
  resetToken: (token: string) => [...authKeys.password(), 'reset-token', token] as const,
  resetPassword: () => [...authKeys.password(), 'reset'] as const,
} as const
