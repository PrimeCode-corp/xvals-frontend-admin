import { z } from 'zod'

const envSchema = z.object({
  VITE_API_URL: z.url({
    protocol: /^https?$/,
    error: (issue) =>
      issue.input === undefined || issue.input === ''
        ? 'falta. Defínela en tu archivo .env (copia .env.example)'
        : `debe ser una URL http(s) válida y se recibió "${String(issue.input)}"`,
  }),
  /**
   * Emula el login en el navegador (usuario `test`, contraseña `test`) mientras el backend no
   * tenga `POST /auth/login`. Nunca la actives en producción.
   */
  VITE_AUTH_MOCK: z.stringbool({ error: 'debe ser "true" o "false"' }).optional().default(false),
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
