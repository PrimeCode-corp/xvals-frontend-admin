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

- `src/app/` — capa de app: providers, router, layouts, `query-client.ts` y páginas que no pertenecen a un módulo (p. ej. `pages/not-found/`). El router es delgado: solo monta páginas importadas desde los barrels.
- `src/modules/{modulo}/` — un módulo por funcionalidad del producto, con `index.ts` (barrel público), `README.md`, `pages/`, `hooks/`, `stores/`, `services/`, `constants/`, `types/` (y `components/`, `utils/` cuando hagan falta).
- `src/shared/` — piezas usadas por 2 o más módulos: `api-client/`, `components/`, `hooks/`, `utils/`, `constants/`, `types/`.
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
- El token y el manejo de 401 se inyectan con `setAuthTokenGetter` y `setUnauthorizedHandler` desde `src/app/providers/AppProviders.tsx`. Cualquier 401 cierra la sesión.

### Backend y entorno

- Backend de producción: `https://xvals-backend-production.up.railway.app/api`. Login: `POST /auth/login` con `{username, password}` → `{token, user: {id, name, email}}` (también `refresh_token` y `expira_en`; el token dura 1 h y el front aún no lo renueva).
- Producción no permite CORS desde `localhost`. Para desarrollar contra ella usa el proxy de Vite (`vite.config.ts`): `VITE_API_URL=/api` y `API_PROXY_TARGET=<origen del backend>` en `.env`. Solo aplica a `npm run dev`; un build (p. ej. el Worker de QA en Cloudflare, `wrangler.jsonc`) necesita la URL absoluta y que el backend permita ese dominio en `CORS_ALLOWED_ORIGINS`.
- `VITE_API_URL` acepta una URL http(s) o una ruta que empiece con `/`. Si necesitas su origen, usa `new URL(env.VITE_API_URL, window.location.origin)`.
- `VITE_AUTH_MOCK=true` emula el login en el navegador (`test`/`test`, token `mock-token`) sin llamar al backend. El backend rechaza ese token con 401 y la sesión se cierra, así que úsalo solo para la UI sin backend. Con un backend real, déjalo en `false`.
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
- Los errores de mutaciones se notifican con un toast desde el `MutationCache` de `src/app/query-client.ts`. No repitas `toast.error` en cada mutación.
- Para mostrar un mensaje de error usa `getErrorMessage` de `@/shared/api-client`.
- Toasts con `toast` de `sonner`. El `<Toaster />` ya está montado en `AppProviders`.

### Nombres

- Las interfaces llevan prefijo `I` (`IAuthSessionState`). Los `type` alias no, incluidos los que salen de `z.infer` (`User`, `LoginRequest`).
- Componentes y hooks: `PascalCase` / `useCamelCase`. Constantes: `SCREAMING_SNAKE_CASE`.

### Routing

- React Router se importa desde `"react-router"`, nunca desde `"react-router-dom"`.
- Las rutas privadas van dentro de `ProtectedRoute`, y las de invitado (login, registro) dentro de `GuestRoute`. Ambos se importan desde `@/modules/auth`.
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
