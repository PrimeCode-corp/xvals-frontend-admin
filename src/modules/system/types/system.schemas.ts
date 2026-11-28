import { z } from 'zod'

// Respuesta de GET /status/

export const systemStatusSchema = z.object({
  database: z
    .object({
      connected: z.boolean(),
      engine: z.string().nullish(),
      name: z.string().nullish(),
    })
    .nullish(),
  waba: z
    .object({
      configured: z.boolean(),
      verified: z.boolean().nullish(),
      template_name: z.string().nullish(),
    })
    .nullish(),
  correo: z
    .object({
      configured: z.boolean(),
      sandbox: z.boolean().nullish(),
      sender_email: z.string().nullish(),
    })
    .nullish(),
  stats: z
    .object({
      total_invitados: z.number().nullish(),
    })
    .nullish(),
})

export type SystemStatus = z.infer<typeof systemStatusSchema>
