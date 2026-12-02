import { z } from 'zod'

// Respuesta de GET /status/. Con rol cliente llegan las mismas claves, pero los identificadores de
// integraciones (motor y nombre de BD, phone_number_id, plantilla, sandbox, remitente) en `null`.

export const systemStatusSchema = z.object({
  database: z
    .object({
      connected: z.boolean(),
      engine: z.string().nullish(),
      name: z.string().nullish(),
      status_message: z.string().nullish(),
    })
    .nullish(),
  waba: z
    .object({
      configured: z.boolean(),
      verified: z.boolean().nullish(),
      phone_number_id: z.string().nullish(),
      template_name: z.string().nullish(),
    })
    .nullish(),
  correo: z
    .object({
      configured: z.boolean(),
      verified: z.boolean().nullish(),
      sandbox: z.boolean().nullish(),
      sender_email: z.string().nullish(),
      source: z.string().nullish(),
      missing: z.array(z.string()).nullish(),
    })
    .nullish(),
  stats: z
    .object({
      total_invitados: z.number().nullish(),
      envios_realizados: z.number().nullish(),
      envios_fallidos: z.number().nullish(),
    })
    .nullish(),
})

export type SystemStatus = z.infer<typeof systemStatusSchema>
