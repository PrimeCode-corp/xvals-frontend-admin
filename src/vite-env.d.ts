/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Úsala a través de `env` de `@/shared/constants/env`, que la valida. */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
