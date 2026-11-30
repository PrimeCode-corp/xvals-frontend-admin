import { z } from 'zod'

const MISSING_MESSAGE = 'falta. Defínela en tu archivo .env (copia .env.example)'
const httpUrlSchema = z.url({ protocol: /^https?$/ })

const envSchema = z.object({
  /**
   * URL http(s) absoluta, o una ruta del mismo origen (`/api`) para usar el proxy de Vite en
   * desarrollo (ver `API_PROXY_TARGET` en `.env.example`).
   */
  VITE_API_URL: z
    .string({ error: MISSING_MESSAGE })
    .refine((value) => value.startsWith('/') || httpUrlSchema.safeParse(value).success, {
      error: (issue) =>
        issue.input === ''
          ? MISSING_MESSAGE
          : `debe ser una URL http(s) válida o una ruta que empiece con "/", y se recibió "${String(issue.input)}"`,
    }),
  /**
   * Emula el login en el navegador (usuario `test`, contraseña `test`) mientras el backend no
   * tenga `POST /auth/login`. Nunca la actives en producción.
   */
  VITE_AUTH_MOCK: z.stringbool({ error: 'debe ser "true" o "false"' }).optional().default(false),
  /**
   * Dominio público de la invitación (sin barra final). Los enlaces de los invitados son
   * `{VITE_INVITACION_URL}/i/<token>`: el mismo que usa el backend en WhatsApp y correo.
   */
  VITE_INVITACION_URL: z
    .url({ protocol: /^https?$/, error: 'debe ser una URL http(s) válida' })
    .optional()
    .default('https://www.xvals.net'),
})

export type Env = z.infer<typeof envSchema>

/** Valida las variables de entorno. Lanza un error que indica qué variable falla. */
export function parseEnv(source: Record<string, unknown>): Env {
  const result = envSchema.safeParse(source)

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Variables de entorno inválidas:\n${details}`)
  }

  return result.data
}

/** Variables de entorno validadas. Úsalas siempre en lugar de `import.meta.env`. */
export const env = parseEnv(import.meta.env)
