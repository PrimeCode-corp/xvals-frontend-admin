/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Úsala a través de `env` de `@/shared/constants/env`, que la valida. */
  readonly VITE_API_URL?: string
  /** `"true"` emula el login (usuario `test`, contraseña `test`). */
  readonly VITE_AUTH_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
