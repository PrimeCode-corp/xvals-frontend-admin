import { z } from 'zod'

// Envío por tandas (lotes): una petición trabaja unos segundos, responde, y el panel pide la
// siguiente con `POST /envios/lotes/:id/continuar/` hasta `terminado`.

/** Qué pasó con un correo. `code` es texto libre y puede faltar: se traduce con `emailErrorMessage`. */
export const emailOutcomeSchema = z.object({
  success: z.boolean(),
  code: z.union([z.string(), z.number()]).nullish(),
  /** Salió hacia el proveedor pero no se sabe si llegó: ni enviado ni fallido. */
  dudoso: z.boolean().nullish(),
})

/** Lo que trae toda respuesta de un envío a varios. Los contadores sueltos son solo de esa tanda. */
export const sendBatchShape = {
  total_procesados: z.number(),
  enviados_exitosos: z.number(),
  fallidos: z.number(),
  dudosos: z.number().default(0),
  /** Id del lote (ausente en un backend anterior, que lo envía todo en una petición). */
  lote: z.number().nullish(),
  terminado: z.boolean().default(true),
  /** Sin resultado todavía. Incluye a los `en_curso`. */
  pendientes: z.number().default(0),
  /** A cuántos les está enviando otra petición ahora mismo (otra pestaña, otro lote…). */
  en_curso: z.number().default(0),
  /** Retoma un envío igual que había quedado a medias. */
  retomado: z.boolean().default(false),
  /** De todo el lote, contando las tandas anteriores. */
  acumulado: z
    .object({ enviados: z.number(), fallidos: z.number(), dudosos: z.number() })
    .nullish(),
  omitidos_ya_enviados: z.number().default(0),
  /** Un envío anterior quedó sin confirmar: no se les reenvía solo. */
  omitidos_dudosos: z.number().default(0),
  /** El envío se cortó y seguir ahora no serviría. `motivo` es texto libre. */
  detenido: z.object({ motivo: z.string(), reintentar_en: z.number().nullish() }).nullish(),
}

const sendBatchDetailSchema = z.object({
  invitado_id: z.number(),
  nombre: z.string(),
  resultado: emailOutcomeSchema.nullish(),
})

/** Respuesta de cualquier tipo de lote. Conserva los `omitidos_*` propios de cada uno. */
export const sendBatchResultSchema = z.looseObject({
  ...sendBatchShape,
  detalles: z.array(sendBatchDetailSchema).nullish(),
})

export type SendBatchDetail = z.infer<typeof sendBatchDetailSchema>
export type SendBatchResult = z.infer<z.ZodObject<typeof sendBatchShape>> & {
  detalles?: SendBatchDetail[] | null
}
