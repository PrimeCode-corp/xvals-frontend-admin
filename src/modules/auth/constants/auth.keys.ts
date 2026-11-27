/** Query key factory del módulo auth. Úsalo para queryKey/mutationKey e invalidaciones. */
export const authKeys = {
  all: ['auth'] as const,
  login: () => [...authKeys.all, 'login'] as const,
  me: () => [...authKeys.all, 'me'] as const,
} as const
