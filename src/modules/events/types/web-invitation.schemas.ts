import { z } from 'zod'

/** Credencial de API que usa la tarjeta de un quinceaños. El secret nunca viene aquí. */
export const eventCredentialSchema = z.object({
  auth_token: z.string(),
  activa: z.boolean(),
  creada_en: z.string(),
  /** `null` si nunca se rotó. */
  rotada_en: z.string().nullable(),
  ultimo_uso: z.string().nullable(),
})

/** `credencial: null`: nunca se generó. */
export const eventCredentialResponseSchema = z.object({
  credencial: eventCredentialSchema.nullable(),
})

/** Al generar y al rotar: la única vez que llega el secret. */
export const issuedCredentialSchema = z.object({
  credencial: eventCredentialSchema,
  secret_token: z.string(),
})

export type EventCredential = z.infer<typeof eventCredentialSchema>
export type IssuedCredential = z.infer<typeof issuedCredentialSchema>
