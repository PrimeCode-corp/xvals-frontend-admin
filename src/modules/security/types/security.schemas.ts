import { z } from 'zod'

import { apiRoleSchema, type Role, roleSchema, UNKNOWN_ROLE } from '@/shared/permissions'

// Respuestas de la API (los campos extra se ignoran)

export const twoFactorStatusSchema = z.object({
  activo: z.boolean(),
  /** La organización exige la verificación en dos pasos: no se puede desactivar. */
  obligatorio: z.boolean(),
  /** Se puede activar (el usuario tiene correo). */
  disponible: z.boolean(),
  canal: z.literal('correo'),
  /** Correo enmascarado, o `null` si no hay. */
  destino: z.string().nullable(),
})

/** Si puede crear un evento y, para un planner, su cupo de eventos. */
export const eventQuotaSchema = z.object({
  puede_crear: z.boolean(),
  /** Por qué no: `limite_eventos`, `anfitrion_con_evento` o `sin_permiso`. */
  motivo: z.string().nullish(),
  /** Todos los del planner, activos y archivados. */
  total: z.number().int().nullish(),
  limite: z.number().int().nullish(),
})

export const accountSchema = z.object({
  id: z.coerce.string(),
  username: z.string(),
  nombres: z.string(),
  apellidos: z.string(),
  /** Nombre para mostrar (lo arma el backend). */
  name: z.string(),
  /** Puede venir vacío: usuarios sin correo. */
  email: z.union([z.email(), z.literal('')]),
  /** `false` con dos pasos activo: el backend rechaza cualquier cambio de correo. */
  email_editable: z.boolean(),
  rol: apiRoleSchema,
  fecha_registro: z.string(),
  ultimo_acceso: z.string().nullable(),
  password_cambiada_en: z.string().nullable(),
  dos_pasos: twoFactorStatusSchema,
  /** Roles que puede dar al crear usuarios. Vacío (o ausente): no gestiona usuarios. */
  roles_asignables: z
    .array(apiRoleSchema)
    .nullish()
    .transform((roles) => (roles ?? []).filter((role): role is Role => role !== UNKNOWN_ROLE)),
  /** Puede crear un anfitrión sin quinceaños (él creará el suyo); si no, el evento es obligatorio. */
  puede_crear_anfitrion_sin_evento: z.boolean().default(false),
  /** Ve los eventos eliminados y los restaura. */
  puede_restaurar_eventos: z.boolean().default(false),
  /** Ausente (backend anterior): no puede crear. */
  eventos: eventQuotaSchema
    .nullish()
    .transform((quota): z.infer<typeof eventQuotaSchema> => quota ?? { puede_crear: false }),
})

export const changePasswordResponseSchema = z.object({
  mensaje: z.string(),
  sesiones_cerradas: z.number().int().nonnegative(),
})

export const twoFactorRequestResponseSchema = z.object({
  destino: z.string(),
  expira_en: z.number().int().nonnegative(),
  reenviar_en: z.number().int().nonnegative(),
})

export const activeSessionSchema = z.object({
  id: z.number().int(),
  actual: z.boolean(),
  creada: z.string(),
  ultima_actividad: z.string().nullable(),
  expira: z.string(),
  ip: z.string().nullable(),
  dispositivo: z.string(),
  user_agent: z.string(),
})

export const activeSessionsSchema = z.array(activeSessionSchema)

export const closeOtherSessionsResponseSchema = z.object({
  cerradas: z.number().int().nonnegative(),
})

// Requests

export const updateAccountRequestSchema = z.object({
  nombres: z.string().optional(),
  apellidos: z.string().optional(),
  email: z.string().optional(),
  password_actual: z.string().optional(),
})

// Formularios

export const accountFormSchema = z.object({
  nombres: z.string().trim().max(150, 'Usa como máximo 150 caracteres'),
  apellidos: z.string().trim().max(150, 'Usa como máximo 150 caracteres'),
  email: z.union([z.email({ error: 'Ingresa un correo válido' }), z.literal('')]),
  /** Solo se pide (y se envía) al cambiar el correo. */
  password_actual: z.string(),
})

export const changePasswordFormSchema = z
  .object({
    password_actual: z.string().min(1, 'Ingresa tu contraseña actual'),
    password_nueva: z.string().min(1, 'Ingresa la contraseña nueva'),
    confirmacion: z.string().min(1, 'Repite la contraseña nueva'),
  })
  .refine((values) => values.password_nueva !== values.password_actual, {
    path: ['password_nueva'],
    error: 'La contraseña nueva debe ser distinta de la actual',
  })
  .refine((values) => values.password_nueva === values.confirmacion, {
    path: ['confirmacion'],
    error: 'Las contraseñas no coinciden',
  })

export const twoFactorCodeFormSchema = z.object({
  codigo: z.string().regex(/^\d{6}$/, 'Ingresa los 6 dígitos del código'),
})

export const currentPasswordFormSchema = z.object({
  password_actual: z.string().min(1, 'Ingresa tu contraseña actual'),
})

// Usuarios del panel (gestión dentro de Seguridad)

export const userStatusSchema = z.enum(['activo', 'invitado', 'desactivado'])

export const managedUserSchema = z.object({
  id: z.coerce.string(),
  username: z.string(),
  nombres: z.string(),
  apellidos: z.string(),
  name: z.string(),
  email: z.union([z.email(), z.literal('')]),
  rol: apiRoleSchema,
  activo: z.boolean(),
  /** `invitado`: aún no creó su contraseña con el enlace del correo. */
  estado: userStatusSchema,
  fecha_registro: z.string(),
  ultimo_acceso: z.string().nullable(),
  dos_pasos_activo: z.boolean(),
  creado_por: z.object({ id: z.coerce.string(), name: z.string() }).nullable(),
  /** Quinceaños de un anfitrión. */
  evento: z.object({ id: z.number().int(), nombre_quinceanera: z.string() }).nullish(),
  /** Es el usuario con sesión: no puede cambiarse el rol ni desactivarse. */
  es_yo: z.boolean(),
  /** El backend decide si quien mira puede editarlo. */
  puede_editar: z.boolean(),
  /** También para reactivarlo. */
  puede_desactivar: z.boolean().default(false),
  puede_cerrar_sesiones: z.boolean().default(false),
})

export const managedUsersSchema = z.array(managedUserSchema)

export const invitationResultSchema = z.object({
  enviada: z.boolean(),
  /** Correo enmascarado al que se envió. */
  destino: z.string().nullable(),
})

export const createUserResponseSchema = managedUserSchema.extend({
  invitacion: invitationResultSchema,
})

export const closeUserSessionsResponseSchema = z.object({
  cerradas: z.number().int().nonnegative(),
})

const userNameField = (label: string) =>
  z.string().trim().min(1, `Ingresa ${label}`).max(150, 'Máximo 150 caracteres')

export const createUserFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Ingresa el usuario')
    .max(150, 'Máximo 150 caracteres')
    .regex(/^[\w.@+-]+$/, 'Solo letras, números y los signos . @ + - _ (sin espacios)'),
  nombres: userNameField('los nombres'),
  apellidos: userNameField('los apellidos'),
  // La invitación llega por correo: es obligatorio.
  email: z.email('Ingresa un correo válido'),
  rol: roleSchema,
  /** Id del quinceaños de un anfitrión; vacío, ninguno. */
  evento: z.string(),
})

export const editUserFormSchema = z.object({
  nombres: userNameField('los nombres'),
  apellidos: userNameField('los apellidos'),
  email: z.email('Ingresa un correo válido'),
})

export const changeRoleFormSchema = z.object({ rol: roleSchema })

export type TwoFactorStatus = z.infer<typeof twoFactorStatusSchema>
export type Account = z.infer<typeof accountSchema>
export type ChangePasswordResponse = z.infer<typeof changePasswordResponseSchema>
export type TwoFactorRequestResponse = z.infer<typeof twoFactorRequestResponseSchema>
export type ActiveSession = z.infer<typeof activeSessionSchema>
export type UpdateAccountRequest = z.infer<typeof updateAccountRequestSchema>
export type AccountFormValues = z.infer<typeof accountFormSchema>
export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>
export type TwoFactorCodeFormValues = z.infer<typeof twoFactorCodeFormSchema>
export type CurrentPasswordFormValues = z.infer<typeof currentPasswordFormSchema>
export type UserStatus = z.infer<typeof userStatusSchema>
export type ManagedUser = z.infer<typeof managedUserSchema>
export type InvitationResult = z.infer<typeof invitationResultSchema>
export type CreateUserResponse = z.infer<typeof createUserResponseSchema>
export type CreateUserFormValues = z.infer<typeof createUserFormSchema>
/** `evento` solo va con el rol `anfitrion`. */
export type CreateUserRequest = Omit<CreateUserFormValues, 'evento'> & { evento?: number }
export type EditUserFormValues = z.infer<typeof editUserFormSchema>
export type ChangeRoleFormValues = z.infer<typeof changeRoleFormSchema>
/** Cambios de `PATCH /usuarios/{id}/`: datos, rol o activar/desactivar. */
export type UpdateUserRequest = Partial<
  EditUserFormValues & ChangeRoleFormValues & { activo: boolean }
>
