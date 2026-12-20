import { ROLES, type Role } from './roles'

const ALL: readonly Role[] = [ROLES.SUPERADMIN, ROLES.ADMIN, ROLES.CLIENT]
const OPERATORS: readonly Role[] = [ROLES.SUPERADMIN, ROLES.ADMIN]
const SUPERADMIN_ONLY: readonly Role[] = [ROLES.SUPERADMIN]

/**
 * Único mapa de permisos del panel: qué roles tienen cada capacidad. Lo usan la navegación, el
 * guard de rutas y los botones de acción. El backend aplica las mismas reglas (403 `sin_permiso`).
 */
export const ROLE_CAPABILITIES = {
  'dashboard.view': ALL,
  'participants.view': ALL,
  /** Crear, editar, eliminar, importar, cambiar o limpiar respuestas y pedir datos. */
  'participants.write': OPERATORS,
  'participants.export': OPERATORS,
  'seating.view': ALL,
  /** Crear, editar y eliminar mesas; sentar, mover o quitar invitados. */
  'seating.write': OPERATORS,
  'attendance.view': ALL,
  /** Registrar, corregir y deshacer el ingreso de los invitados en la puerta. */
  'attendance.write': OPERATORS,
  'deliveries.view': ALL,
  /** Envío individual (fila, vista previa) y masivo. */
  'deliveries.send': OPERATORS,
  'chat.use': OPERATORS,
  'assistant.use': OPERATORS,
  'settings.manage': OPERATORS,
  /** Detalles del sistema: motor de BD, plantilla de WhatsApp, remitente (el cliente no los recibe). */
  'system.details': OPERATORS,
  'integrations.manage': SUPERADMIN_ONLY,
  'api-reference.view': SUPERADMIN_ONLY,
  'account.manage': ALL,
  /** Ver y gestionar usuarios (el administrador, solo los clientes que creó). */
  'users.manage': OPERATORS,
  /** Elegir el rol al crear o editar un usuario (el administrador solo crea clientes). */
  'users.assign-role': SUPERADMIN_ONLY,
  /** Ver quién creó cada usuario. */
  'users.view-creator': SUPERADMIN_ONLY,
} as const satisfies Record<string, readonly Role[]>

export type Capability = keyof typeof ROLE_CAPABILITIES

/** `true` si el rol tiene la capacidad. Sin rol conocido (aún cargando), nada está permitido. */
export function roleCan(role: Role | null | undefined, capability: Capability): boolean {
  return role != null && ROLE_CAPABILITIES[capability].includes(role)
}
