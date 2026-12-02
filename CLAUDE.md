# CLAUDE.md

Convenciones del proyecto. Síguelas en todo cambio.

## Stack

- Node 26 (`.node-version`, `engines: >=26`)
- React + Vite + TypeScript
- Tailwind CSS v4 (plugin `@tailwindcss/vite`, sin `tailwind.config.js`)
- TanStack Query v5 para datos del servidor
- Zustand 5 para estado de UI y sesión
- axios para HTTP
- React Router v7 (modo declarativo)
- shadcn/ui para componentes de UI (preset `nova`, base **Base UI**, iconos `lucide-react`)
- Zod 4 para validación
- React Hook Form + `@hookform/resolvers` para formularios
- react-error-boundary + Sonner para errores y notificaciones
- Vitest + Testing Library + MSW para tests
- oxlint para lint y Oxfmt para formato

## Arquitectura

La arquitectura sigue la skill `frontend-architecture` (`.claude/skills/frontend-architecture/SKILL.md`):

- `src/app/` — capa de app: providers, router, layouts, `query-client.ts` y páginas que no pertenecen a un módulo (`pages/not-found/`, `pages/no-access/`). El router es delgado: solo monta páginas importadas desde los barrels.
- `src/modules/{modulo}/` — un módulo por funcionalidad del producto, con `index.ts` (barrel público), `README.md`, `pages/`, `hooks/`, `stores/`, `services/`, `constants/`, `types/` (y `components/`, `utils/` cuando hagan falta).
- `src/shared/` — piezas usadas por 2 o más módulos: `api-client/`, `components/`, `hooks/`, `permissions/`, `utils/`, `constants/`, `types/`.
- `src/test/` — infraestructura de tests (setup, MSW, `renderWithProviders`). Queda fuera de la arquitectura de módulos.

### Imports

- Entre módulos solo se importa a través de `@/modules/{modulo}` (el barrel). Nunca rutas internas de otro módulo.
- `shared` nunca importa desde `modules`.
- Para imports internos usa el alias `@/`, no rutas relativas largas. Dentro del mismo módulo se permiten rutas relativas.

### Promoción de código

- El código nace en el ámbito más estrecho que lo usa y se promueve hacia afuera solo cuando aparece un segundo consumidor: página → módulo → shared.

### Páginas

- Cada página es una carpeta en `kebab-case`: `pages/{pagina}/{pagina}.tsx`, `{pagina}.styles.ts` e `index.ts`.
- `README.md` solo a nivel de módulo. No crees un README por página.

## Reglas

### HTTP

- Todas las llamadas HTTP usan `apiClient` de `@/shared/api-client`, dentro de `services/` del módulo.
- Nunca uses `fetch` ni crees otra instancia de axios.
- El token, la renovación de la sesión y el cierre por 401 se inyectan con `setAuthTokenGetter`, `setSessionRefresher` y `setUnauthorizedHandler` desde `connectSession` (`src/app/providers/session.ts`, llamado en `AppProviders`). `shared` no conoce al módulo `auth`: solo recibe esas tres funciones.

### Sesión y permisos

El detalle de cada flujo está en `src/modules/auth/README.md` y `src/modules/security/README.md`. Lo que afecta a cualquier módulo:

- **Contrato del login.** `POST /auth/login {username, password}` responde una de dos cosas (`loginResponseSchema`):
  - la sesión: `{token, refresh_token, expira_en, refresh_expira_en, user: {id, name, email, rol}}`. El token dura 1 h; el refresh, 7 días y se rota en cada uso;
  - un desafío de dos pasos: `{requiere_2fa: true, desafio, canal: "correo", destino, expira_en, reenviar_en}`. La sesión llega después, en `POST /auth/2fa/verificar {desafio, codigo}`.
- **Un 401 no cierra la sesión.** Ante un 401 de cualquier ruta que no empiece con `/auth/`, el `apiClient` renueva la sesión (`POST /auth/refresh`) y reintenta la petición una vez. Varias peticiones con 401 a la vez comparten una sola renovación, y varias pestañas también (`navigator.locks` + evento `storage`).
  - La sesión se cierra (`logout('expired')`) solo si el refresh responde 400, 401, 403 o 410, o si la petición reintentada vuelve a dar 401.
  - Un fallo de red, un 429 o un 5xx al renovar deja la sesión en pie: la petición falla y nada más.
  - Las rutas `/auth/*` manejan sus propios 401 (credenciales incorrectas, refresh vencido). Por eso un servicio nuevo que necesite sesión **no** va bajo `/auth/`: la cuenta está en `/cuenta/*` por este motivo.
- **Un 403 tampoco cierra la sesión.** `403 {motivo: "sin_permiso"}` significa que el rol no puede hacer eso; el mensaje va al toast global o al formulario.
- **Los errores se distinguen por `motivo`, no por el status.** Usa `parseApiError`, `getRetryAfter` y `API_ERROR_REASONS` de `@/shared/api-client`. Un 429 trae `reintentar_en` (segundos): muéstralo con `RetryAfterNotice` y deshabilita el envío mientras dure.
- **Roles.** `superadmin`, `administrador` y `cliente` (solo lectura). El único mapa rol → capacidad es `ROLE_CAPABILITIES` (`@/shared/permissions`).
  - Se consulta con `usePermissions()` de `@/modules/security`: `can('participants.write')`. Nunca compares el rol a mano en una página (`role === 'superadmin'`).
  - Una acción o página nueva: agrega su capacidad al mapa, envuelve la ruta en `RequirePermission` (`src/app/router/`) y filtra el botón o la entrada del menú con `can(...)`.
  - Mientras el rol no se conoce (`isPending`) nada está permitido: no asumas un rol por defecto.
  - Esto solo decide qué se muestra. Quien autoriza es el backend, que aplica las mismas reglas; si cambian allí, actualiza el mapa.
- **Sesión en el store.** `useAuthSessionStore` guarda solo `token`, `refreshToken`, sus vencimientos y la identidad que devolvió el login (persistidos en `localStorage`, clave `auth-storage`). Los datos de la cuenta (nombre actual, rol vigente, dos pasos) salen de `useAccount()` (`GET /cuenta/`), no del store.

### Backend y entorno

- Backend: `https://api.xvals.net/api` (producción) y `https://qa-api.xvals.net/api` (QA). El panel se sirve en `https://console.xvals.net` y `https://qa-console.xvals.net`.
- QA y producción no permiten CORS desde `localhost`. Para desarrollar contra QA usa el proxy de Vite (`vite.config.ts`): `VITE_API_URL=/api` y `API_PROXY_TARGET=<origen del backend>` en `.env`. Solo aplica a `npm run dev`; un build (p. ej. el Worker de QA en Cloudflare, `wrangler.jsonc`) necesita la URL absoluta y que el backend permita ese dominio en `CORS_ALLOWED_ORIGINS` (el origen exacto, sin barra final).
- Los enlaces de los correos (invitación de un usuario, recuperar contraseña) apuntan a `{PANEL_BASE_URL}/restablecer/<token>`, una variable del backend: debe ser el dominio del panel de ese entorno.
- `VITE_API_URL` acepta una URL http(s) o una ruta que empiece con `/`. Si necesitas su origen, usa `new URL(env.VITE_API_URL, window.location.origin)`.
- Vite solo lee `.env` y `vite.config.ts` al arrancar: reinicia `npm run dev` después de cambiarlos. Si ya hay un dev server de este proyecto corriendo, Vite se niega a abrir otro (usa `--bypass-lock` y otro `--port`).

### Estado

- **Datos del servidor:** TanStack Query, mediante hooks del módulo (`useQuery`/`useMutation`) que llaman a `services/`. Cada módulo tiene su query key factory en `constants/`.
- **UI y sesión:** Zustand. Nunca copies respuestas del servidor a un store.
- No propongas otras librerías de estado (Redux, Jotai, MobX, Context para estado global, etc.).
- Un store por módulo, en `stores/{modulo}.store.ts`, con hook `use{Modulo}{Proposito}Store` (p. ej. `useAuthSessionStore`). Patrón `create<IState>()(...)`, selectores y `reset`.

### Validación (Zod 4)

- Usa la API de Zod 4 (`z.email()`, `z.url()`, parámetro `error`), según la skill `zod`.
- Variables de entorno solo a través de `env` de `@/shared/constants/env`, nunca `import.meta.env` directo. Una variable nueva se agrega al schema de ese archivo y a `.env.example`.
- Las respuestas de la API se validan con `.parse()` en `services/` antes de devolverlas.
- Los schemas van en `types/{modulo}.schemas.ts` y los tipos se derivan con `z.infer`.

### Formularios

- React Hook Form + `zodResolver` + los componentes de formulario de shadcn (`FieldGroup`, `Field`, `FieldLabel`, `FieldError`, `Input`).
- `data-invalid` en `Field` y `aria-invalid` en el control.
- Nunca formularios con `useState` por campo.
- Sigue la skill `react-hook-form` (defaultValues completos, modo `onSubmit` salvo justificación, schema fuera del render). Excepción: los errores del servidor al enviar se notifican con el toast del `MutationCache`, no con `setError('root.serverError')`. Usa `setError(campo)` solo cuando el backend indique qué campo falla.

### Errores y notificaciones

- Los errores de render los captura `AppErrorBoundary` (`src/app/providers/`). Envuelve toda la app y el `<Outlet />` de `MainLayout`, y "Reintentar" reinicia también las queries con error.
- Los errores de mutaciones se notifican con un toast desde el `MutationCache` de `src/app/query-client.ts`. No repitas `toast.error` en cada mutación. Si el formulario ya muestra el error (campo, intentos restantes, cuenta regresiva), la mutación lleva `meta: { skipErrorToast: true }` para no avisar dos veces.
- Para mostrar un mensaje de error usa `getErrorMessage` de `@/shared/api-client`.
- Toasts con `toast` de `sonner`. El `<Toaster />` ya está montado en `AppProviders`.

### Nombres

- Las interfaces llevan prefijo `I` (`IAuthSessionState`). Los `type` alias no, incluidos los que salen de `z.infer` (`User`, `LoginRequest`).
- Componentes y hooks: `PascalCase` / `useCamelCase`. Constantes: `SCREAMING_SNAKE_CASE`.

### Routing

- React Router se importa desde `"react-router"`, nunca desde `"react-router-dom"`.
- Las rutas privadas van dentro de `ProtectedRoute`, y las de invitado (login, recuperar contraseña) dentro de `GuestRoute`. Ambos se importan desde `@/modules/auth`.
- Cada ruta privada va además dentro de `RequirePermission` con su capacidad. Sin permiso no redirige: se queda en la URL y muestra "No tienes acceso a esta sección".
- `/restablecer/:token` y la página pública del invitado van fuera de ambos: funcionan con o sin sesión.
- `MainLayout` solo envuelve las rutas privadas. Las de invitado y la 404 van sin layout. El `AppErrorBoundary` global de `AppProviders` cubre todas las rutas.

### UI

- Los componentes de shadcn viven en `src/shared/components/ui/`. Se agregan con `npx shadcn@latest add <componente>`, nunca se crean desde cero a mano.
- Cuando la UI necesite personalizarse (identidad visual, medidas, variantes nuevas como `whatsapp` en `Button`), se pueden editar a mano los estilos y las variantes de esos componentes. Mantén su estructura y su API (props, `data-slot`, primitivas de Base UI) y cambia solo clases y variantes.
- Antes de volver a correr `npx shadcn@latest add` sobre un componente ya personalizado, responde "no" a sobrescribirlo (o revisa el diff después). Si no, se pierden los cambios.
- Después de `npx shadcn@latest add`, corre `npm run format`.
- La base es Base UI, no Radix: para triggers personalizados usa la prop `render`, no `asChild`.
- Para combinar clases usa `cn` de `@/shared/utils/cn`. Los componentes que genera shadcn pueden importar `cn` directamente del paquete `cn`; es la misma función, déjalos como vienen.
- Iconos: `lucide-react`.

### Estilos

- Tailwind primero. CSS propio solo para lo que Tailwind no cubre.
- Las clases de cada página o layout van en su `{nombre}.styles.ts` co-ubicado, cada string envuelto en `cn(...)` para que Oxfmt ordene las clases (`sortTailwindcss.functions`).
- No uses `style={{...}}` inline.

### Tests

- Vitest + Testing Library + MSW. Los tests van junto al código como `*.test.ts(x)`.
- Para renderizar usa `renderWithProviders` (o `renderHookWithProviders`) de `@/test/render`.
- Nunca mockees axios directamente: mockea la red con handlers de MSW (`src/test/msw/handlers.ts`). Para los casos de error usa `server.use(...)` en el test.
- Se usa MSW 3: `onUnhandledFrame` en lugar de `onUnhandledRequest`, e imports desde `msw/http` (y `msw/node` para el server). Si un ejemplo (de la skill `msw` o de otra fuente) usa la API de v2, manda la API de la v3.
- Testea comportamiento (lo que ve el usuario o el estado), no los requests.

### Formato

- Formato con Oxfmt (`.oxfmtrc.json`): ordena imports y clases de Tailwind. Corre `npm run format` antes de terminar una tarea.

## Comandos

- `npm run dev` — servidor de desarrollo
- `npm run build` — type-check + build de producción
- `npm run lint` — oxlint
- `npm run format` / `npm run format:check` — Oxfmt
- `npm test` / `npm run test:run` — Vitest (watch / una pasada)
