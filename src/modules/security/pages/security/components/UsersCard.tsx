import {
  Ellipsis,
  LogOut,
  Mail,
  Pencil,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserRound,
  Users,
  UserX,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { getErrorMessage } from '@/shared/api-client'
import { Callout } from '@/shared/components/callout'
import { EmptyState } from '@/shared/components/empty-state'
import { TableSkeletonRows } from '@/shared/components/table-skeleton-rows'
import { ToneBadge } from '@/shared/components/tone-badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/components/ui/alert-dialog'
import { Button } from '@/shared/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'
import { type ApiRole, ROLE_LABELS, type Role, UNKNOWN_ROLE } from '@/shared/permissions'
import type { Tone } from '@/shared/types/tone'
import { quinceaneraFullName } from '@/shared/utils/event-info'
import { formatRelative } from '@/shared/utils/format-date'

import { usePermissions } from '../../../hooks/usePermissions'
import { useResendInvitationAction } from '../../../hooks/useResendInvitationAction'
import { useCloseUserSessions, useUpdateUser } from '../../../hooks/useUserMutations'
import { useUsers } from '../../../hooks/useUsers'
import type { ManagedUser, UserStatus } from '../../../types/security.schemas'
import { securityCardStyles as styles } from '../security.styles'
import { ChangeRoleDialog } from './ChangeRoleDialog'
import { CreateUserDialog, type IHostEvent } from './CreateUserDialog'
import { EditUserDialog } from './EditUserDialog'

const ROLE_TONES: Record<ApiRole, Tone> = {
  superadmin: 'primary',
  administrador: 'accent',
  planner: 'info',
  anfitrion: 'success',
  cliente: 'neutral',
  desconocido: 'warning',
}

const STATUS_BADGES: Record<UserStatus, [Tone, string]> = {
  activo: ['success', 'Activo'],
  invitado: ['info', 'Invitado'],
  desactivado: ['neutral', 'Desactivado'],
}

type Confirmation = { kind: 'deactivate' | 'close-sessions'; user: ManagedUser }

type UserWithKnownRole = ManagedUser & { rol: Role }

const hasKnownRole = (user: ManagedUser): user is UserWithKnownRole => user.rol !== UNKNOWN_ROLE

const displayName = (user: ManagedUser) => user.name || user.username

interface IUsersCardProps {
  /** Lleva a la pestaña "Mi cuenta" (la fila propia no tiene acciones aquí). */
  onOpenMyAccount: () => void
  /** Quinceaños que se ofrecen al crear un anfitrión. */
  hostEvents?: readonly IHostEvent[]
}

/** Usuarios del panel: alta por invitación, datos, rol, activar/desactivar y sesiones. */
export function UsersCard({ onOpenMyAccount, hostEvents }: IUsersCardProps) {
  const { can } = usePermissions()
  const canChangeRole = can('users.change-role')
  const showCreator = can('users.view-creator')
  const { data: users, isPending, isError, error, refetch } = useUsers()
  const update = useUpdateUser()
  const closeSessions = useCloseUserSessions()
  const { resend } = useResendInvitationAction()

  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<ManagedUser | null>(null)
  const [changingRole, setChangingRole] = useState<UserWithKnownRole | null>(null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  const columns = showCreator ? 9 : 8

  const reactivate = (user: ManagedUser) =>
    update.mutate(
      { id: user.id, changes: { activo: true } },
      { onSuccess: () => toast.success(`Reactivamos a ${displayName(user)}.`) },
    )

  const onConfirm = () => {
    if (!confirmation) return
    const { kind, user } = confirmation
    if (kind === 'deactivate') {
      update.mutate(
        { id: user.id, changes: { activo: false } },
        {
          onSuccess: () => toast.success(`Desactivamos a ${displayName(user)}.`),
          onSettled: () => setConfirmation(null),
        },
      )
    } else {
      closeSessions.mutate(user.id, {
        onSuccess: (count) =>
          toast.success(
            count === 0
              ? `${displayName(user)} no tenía sesiones abiertas.`
              : `Cerramos ${count === 1 ? '1 sesión' : `${count} sesiones`} de ${displayName(user)}.`,
          ),
        onSettled: () => setConfirmation(null),
      })
    }
  }

  const renderActions = (user: ManagedUser) => {
    if (user.es_yo) {
      return (
        <Button variant="ghost" size="sm" onClick={onOpenMyAccount}>
          <UserRound /> Mi cuenta
        </Button>
      )
    }
    const canCloseSessions = user.puede_cerrar_sesiones && user.estado === 'activo'
    if (!user.puede_editar && !user.puede_desactivar && !canCloseSessions) return null

    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              title="Acciones"
              aria-label={`Acciones para ${displayName(user)}`}
            />
          }
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {user.puede_editar && (
            <DropdownMenuItem onClick={() => setEditing(user)}>
              <Pencil /> Editar datos
            </DropdownMenuItem>
          )}
          {user.puede_editar && canChangeRole && hasKnownRole(user) && (
            <DropdownMenuItem onClick={() => setChangingRole(user)}>
              <ShieldCheck /> Cambiar rol
            </DropdownMenuItem>
          )}
          {user.puede_editar && user.estado === 'invitado' && (
            <DropdownMenuItem onClick={() => resend(user)}>
              <Mail /> Reenviar invitación
            </DropdownMenuItem>
          )}
          {canCloseSessions && (
            <DropdownMenuItem onClick={() => setConfirmation({ kind: 'close-sessions', user })}>
              <LogOut /> Cerrar sus sesiones
            </DropdownMenuItem>
          )}
          {user.puede_desactivar && (user.puede_editar || canCloseSessions) && (
            <DropdownMenuSeparator />
          )}
          {!user.puede_desactivar ? null : user.activo ? (
            <DropdownMenuItem
              variant="destructive"
              onClick={() => setConfirmation({ kind: 'deactivate', user })}
            >
              <UserX /> Desactivar
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => reactivate(user)}>
              <UserCheck /> Reactivar
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <Card>
      <CardHeader className={styles.header}>
        <CardTitle>
          <Users />
          Usuarios
        </CardTitle>
        <CardDescription>
          {canChangeRole
            ? 'Quién puede entrar al panel y con qué rol. Los nuevos usuarios reciben una invitación por correo.'
            : 'Los usuarios que puedes gestionar. Reciben una invitación por correo para entrar al panel.'}
        </CardDescription>
        <CardAction>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <UserPlus />
            Nuevo usuario
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {isError ? (
          <Callout tone="danger" title={getErrorMessage(error)}>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Reintentar
            </Button>
          </Callout>
        ) : (
          <Table aria-label="Usuarios">
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Último acceso</TableHead>
                <TableHead>Dos pasos</TableHead>
                {showCreator && <TableHead>Creado por</TableHead>}
                <TableHead className={styles.actionsCell}>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending ? (
                <TableSkeletonRows rows={3} cols={columns} />
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns}>
                    <EmptyState
                      icon={Users}
                      title="Aún no hay usuarios"
                      description="Crea el primero: le llegará una invitación para elegir su contraseña."
                    />
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => {
                  const [statusTone, statusLabel] = STATUS_BADGES[user.estado]
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <span className={styles.userName}>
                          {user.name || '—'}
                          {user.es_yo && (
                            <ToneBadge tone="success" size="sm">
                              Tú
                            </ToneBadge>
                          )}
                        </span>
                      </TableCell>
                      <TableCell className={styles.mono}>{user.username}</TableCell>
                      <TableCell>
                        {user.email || <span className={styles.hint}>Sin correo</span>}
                      </TableCell>
                      <TableCell>
                        <ToneBadge tone={ROLE_TONES[user.rol]} size="sm">
                          {ROLE_LABELS[user.rol]}
                        </ToneBadge>
                        {user.evento && (
                          <span className={styles.userEvent}>
                            Quinceaños de {quinceaneraFullName(user.evento.nombre_quinceanera)}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <ToneBadge tone={statusTone} size="sm">
                          {statusLabel}
                        </ToneBadge>
                      </TableCell>
                      <TableCell>{formatRelative(user.ultimo_acceso) || 'Nunca'}</TableCell>
                      <TableCell>{user.dos_pasos_activo ? 'Activa' : 'No'}</TableCell>
                      {showCreator && <TableCell>{user.creado_por?.name ?? '—'}</TableCell>}
                      <TableCell className={styles.actionsCell}>{renderActions(user)}</TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} hostEvents={hostEvents} />
      {editing && (
        <EditUserDialog key={editing.id} user={editing} onClose={() => setEditing(null)} />
      )}
      {changingRole && (
        <ChangeRoleDialog
          key={changingRole.id}
          user={changingRole}
          onClose={() => setChangingRole(null)}
        />
      )}

      <AlertDialog
        open={confirmation !== null}
        onOpenChange={(open) => !open && setConfirmation(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmation?.kind === 'deactivate'
                ? `¿Desactivar a ${confirmation && displayName(confirmation.user)}?`
                : `¿Cerrar las sesiones de ${confirmation && displayName(confirmation.user)}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmation?.kind === 'deactivate'
                ? 'No podrá iniciar sesión y se cerrarán sus sesiones abiertas. Puedes reactivarlo cuando quieras.'
                : 'Tendrá que volver a iniciar sesión en todos sus dispositivos.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={onConfirm}
              disabled={update.isPending || closeSessions.isPending}
            >
              {confirmation?.kind === 'deactivate' ? 'Desactivar' : 'Cerrar sesiones'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
