import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'

import { securityKeys } from '../constants/security.keys'
import { usersService } from '../services/users.service'
import type { ManagedUser } from '../types/security.schemas'

/** Escribe en la lista el usuario que devolvió el backend (nuevo o actualizado). */
function upsertUser(queryClient: QueryClient, user: ManagedUser) {
  queryClient.setQueryData<ManagedUser[]>(securityKeys.users(), (users) => {
    if (!users) return users
    const exists = users.some((u) => u.id === user.id)
    return exists ? users.map((u) => (u.id === user.id ? user : u)) : [...users, user]
  })
  // Si me edité a mí mismo, la cuenta (Mis datos, nombre del menú) también cambió.
  if (user.es_yo) void queryClient.invalidateQueries({ queryKey: securityKeys.account() })
}

/** Crea un usuario e invita por correo. Los errores se muestran en el formulario. */
export function useCreateUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.createUser(),
    mutationFn: usersService.createUser,
    meta: { skipErrorToast: true },
    onSuccess: ({ invitacion: _invitacion, ...user }, { evento }) => {
      upsertUser(queryClient, user)
      // Con un anfitrión nuevo cambian el evento y lo que se puede hacer en él
      if (evento !== undefined) void queryClient.invalidateQueries()
    },
  })
}

/**
 * Datos, rol o activar/desactivar. Los errores van al toast global (409 `propio_usuario`,
 * `ultimo_superadmin`, 403), salvo que el llamador pase `meta` en un formulario.
 */
export function useUpdateUser({ inForm = false }: { inForm?: boolean } = {}) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.updateUser(),
    mutationFn: usersService.updateUser,
    meta: inForm ? { skipErrorToast: true } : undefined,
    onSuccess: (user) => upsertUser(queryClient, user),
  })
}

/** Reenvía la invitación a un usuario `invitado`. La tarjeta avisa de 409 y 429. */
export function useResendInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: securityKeys.resendInvitation(),
    mutationFn: usersService.resendInvitation,
    meta: { skipErrorToast: true },
    // 409 `ya_activo`: ya creó su contraseña; la lista estaba desactualizada.
    onError: () => queryClient.invalidateQueries({ queryKey: securityKeys.users() }),
  })
}

/** Cierra todas las sesiones de un usuario. Los errores, al toast global. */
export function useCloseUserSessions() {
  return useMutation({
    mutationKey: securityKeys.closeUserSessions(),
    mutationFn: usersService.closeUserSessions,
  })
}
