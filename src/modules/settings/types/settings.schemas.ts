import { z } from 'zod'

/** Configuración general del evento (`GET/PATCH /configuracion/`). */
export const appSettingsSchema = z.object({
  /** Si es `false`, el DNI no se pide ni se muestra (los guardados se ocultan, no se borran). */
  solicitar_dni: z.boolean(),
  actualizado_en: z.string().nullish(),
})

export type AppSettings = z.infer<typeof appSettingsSchema>
export type UpdateAppSettingsRequest = Partial<Pick<AppSettings, 'solicitar_dni'>>
