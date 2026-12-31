import type { EventPermissions } from '../types/events.schemas'

/** Capacidades que dependen del evento → el permiso (o cualquiera de los permisos) de `evento.permisos`. */
export const EVENT_CAPABILITIES = {
  /** Crear, editar, eliminar, importar y cambiar o limpiar respuestas. */
  'participants.write': 'gestionar_invitados',
  'participants.export': 'exportar',
  /** Ver a los invitados eliminados y restaurarlos. */
  'participants.restore': 'restaurar_invitados',
  /** Crear, editar y eliminar mesas; sentar, mover o quitar invitados. */
  'seating.write': 'gestionar_mesas',
  /** Registrar, corregir y deshacer el ingreso de los invitados en la puerta. */
  'attendance.write': 'registrar_asistencia',
  'deliveries.view': 'ver_envios',
  /** Todo lo que manda un mensaje al invitado: invitaciones (una o en masa), avisos y pedir datos. */
  'deliveries.send': 'enviar',
  /** Abrir WhatsApp con la invitación escrita y marcarla como enviada a mano. */
  'invitations.manual': 'invitar_manual',
  'chat.use': 'chat',
  'assistant.use': 'asistente',
  'settings.manage': 'configurar',
  /** Sección "Invitación web": cada tarjeta exige su propio permiso. */
  'web-invitation.view': ['gestionar_invitacion_web', 'gestionar_credencial'],
} as const satisfies Record<string, keyof EventPermissions | readonly (keyof EventPermissions)[]>

export type EventCapability = keyof typeof EVENT_CAPABILITIES
