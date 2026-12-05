import { z } from 'zod'

// ---------- WhatsApp Business (Meta) ----------

export const wabaConfigSchema = z.object({
  waba_id: z.string().nullish(),
  phone_number_id: z.string().nullish(),
  access_token: z.string().nullish(),
  template_name: z.string().nullish(),
  language_code: z.string().nullish(),
  verificado: z.boolean().nullish(),
  ultimo_mensaje_prueba: z.string().nullish(),
})

export const saveWabaConfigResponseSchema = z.object({
  config: wabaConfigSchema.nullish(),
})

export const wabaTestResultSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      verified_name: z.string().nullish(),
      display_phone_number: z.string().nullish(),
      quality_rating: z.string().nullish(),
    })
    .nullish(),
  error: z.string().nullish(),
  code: z.union([z.string(), z.number()]).nullish(),
})

export const wabaConfigFormSchema = z.object({
  waba_id: z.string().trim(),
  phone_number_id: z.string().trim().min(1, 'El Phone Number ID es obligatorio'),
  access_token: z.string().trim().min(1, 'El access token es obligatorio'),
  template_name: z.string().trim(),
  language_code: z.string().trim(),
})

export const wabaTestRequestSchema = wabaConfigFormSchema.pick({
  phone_number_id: true,
  access_token: true,
})

// ---------- Correo (Mailtrap) ----------

const dnsRecordSchema = z.object({ tipo: z.string(), nombre: z.string(), valor: z.string() })

/**
 * Foto de perfil del remitente: los clientes de correo la toman del registro BIMI del dominio (DNS).
 * El backend devuelve los registros a crear a partir de `foto_perfil_url` y del correo remitente.
 */
export const bimiSchema = z.object({
  registro: dnsRecordSchema,
  dmarc: dnsRecordSchema.nullish(),
  avisos: z.array(z.string()).default([]),
})

export const mailtrapConfigSchema = z.object({
  sender_email: z.string().nullish(),
  sender_name: z.string().nullish(),
  use_sandbox: z.boolean(),
  inbox_id: z.union([z.string(), z.number()]).nullish(),
  has_token: z.boolean().nullish(),
  api_token_masked: z.string().nullish(),
  ultimo_mensaje_prueba: z.string().nullish(),
  foto_perfil_url: z.string().nullish(),
  foto_perfil_bimi: bimiSchema.nullish(),
})

/** Configuración efectiva (la del panel o la del archivo .env del backend). */
export const mailtrapStateSchema = z.object({
  configured: z.boolean(),
  verified: z.boolean().nullish(),
  sandbox: z.boolean().nullish(),
  source: z.string().nullish(),
})

/** GET, POST y DELETE de /correo/config/ devuelven lo mismo. */
export const mailtrapConfigResponseSchema = z.object({
  config: mailtrapConfigSchema.nullish(),
  estado: mailtrapStateSchema.nullish(),
})

export const mailtrapTestResultSchema = z.object({
  success: z.boolean(),
  message: z.string().nullish(),
  error: z.string().nullish(),
  code: z.union([z.string(), z.number()]).nullish(),
  estado: mailtrapStateSchema.nullish(),
})

export const mailtrapConfigFormSchema = z
  .object({
    /** Solo es obligatorio si el panel aún no tiene un token guardado. */
    has_saved_token: z.boolean(),
    api_token: z.string().trim(),
    sender_email: z.email({
      error: (issue) =>
        issue.input === '' ? 'El correo remitente es obligatorio' : 'Ingresa un correo válido',
    }),
    sender_name: z.string().trim(),
    use_sandbox: z.boolean(),
    inbox_id: z.string().trim().regex(/^\d*$/, 'Solo números'),
    foto_perfil_url: z
      .string()
      .trim()
      .refine((v) => v === '' || /^https:\/\/\S+$/i.test(v), 'Debe ser una URL https'),
  })
  .superRefine((data, ctx) => {
    if (!data.has_saved_token && !data.api_token) {
      ctx.addIssue({
        code: 'custom',
        path: ['api_token'],
        message: 'El token de API es obligatorio',
        input: data.api_token,
      })
    }
    if (data.use_sandbox && !data.inbox_id) {
      ctx.addIssue({
        code: 'custom',
        path: ['inbox_id'],
        message: 'El Inbox ID es obligatorio en Sandbox',
        input: data.inbox_id,
      })
    }
  })

export const mailtrapTestFormSchema = z.object({
  destino: z.email({
    error: (issue) =>
      issue.input === '' ? 'Ingresa el correo de destino' : 'Ingresa un correo válido',
  }),
})

export type WabaConfig = z.infer<typeof wabaConfigSchema>
export type WabaTestResult = z.infer<typeof wabaTestResultSchema>
export type WabaConfigFormValues = z.infer<typeof wabaConfigFormSchema>
export type WabaTestRequest = z.infer<typeof wabaTestRequestSchema>
export type MailtrapConfig = z.infer<typeof mailtrapConfigSchema>
export type MailtrapBimi = z.infer<typeof bimiSchema>
export type MailtrapState = z.infer<typeof mailtrapStateSchema>
export type MailtrapConfigResponse = z.infer<typeof mailtrapConfigResponseSchema>
export type MailtrapTestResult = z.infer<typeof mailtrapTestResultSchema>
export type MailtrapConfigFormValues = z.infer<typeof mailtrapConfigFormSchema>
/** Lo que se envía al backend: el formulario sin el campo de control `has_saved_token`. */
export type SaveMailtrapConfigRequest = Omit<MailtrapConfigFormValues, 'has_saved_token'>
export type MailtrapTestFormValues = z.infer<typeof mailtrapTestFormSchema>
