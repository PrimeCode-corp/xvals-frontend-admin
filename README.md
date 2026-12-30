# React Template

Plantilla base para proyectos React con arquitectura modular.

## Qué incluye

- **Node 26** (`.node-version` y `engines` en `package.json`)
- **React + Vite + TypeScript**
- **Tailwind CSS v4** vía `@tailwindcss/vite`
- **TanStack Query v5** para datos del servidor, con Devtools solo en desarrollo
- **Zustand 5** para estado de UI y sesión
- **axios** con un único `apiClient` que añade el token `Bearer` y cierra la sesión ante un 401
- **React Router v7** en modo declarativo, con layout principal, login y página 404
- **Rutas protegidas:** `ProtectedRoute` (redirige a `/login` y vuelve a la ruta de origen tras el login) y `GuestRoute`
- **shadcn/ui** ya configurado (preset `nova`, base **Base UI**, iconos `lucide-react`) con `button`, `input`, `label`, `field` y `sonner`
- **Zod 4** para validar las variables de entorno al arrancar (`env`) y las respuestas de la API
- **React Hook Form** + `zodResolver` con los componentes `Field` de shadcn (formulario de login de ejemplo)
- **Errores y notificaciones:** `AppErrorBoundary` (react-error-boundary + `QueryErrorResetBoundary`), toasts de Sonner para errores de mutaciones y `getErrorMessage()`
- **Vitest + Testing Library + MSW** con `renderWithProviders` y tests de ejemplo
- **oxlint** para linting y **Oxfmt** para formato (ordena imports y clases de Tailwind)
- Alias `@/` → `src/`
- Skills de Claude Code en `.claude/skills/` y convenciones en `CLAUDE.md`

## Arquitectura

El código se organiza según la skill `frontend-architecture`. `src/app/` es la capa de aplicación: providers, router, layouts y el `QueryClient`. `src/modules/` contiene un módulo por funcionalidad (`auth`, `events`, `dashboard`, `participants`, `seating`, `attendance`, `chat`, `deliveries`, `integrations`, `api-reference`, `invitation`, `assistant`, `system`), cada uno con sus páginas, hooks, store, servicios, constantes y tipos, y un `index.ts` que es su única API pública. `src/shared/` reúne lo que usan dos o más módulos: el `apiClient`, los componentes de shadcn, `cn()` y demás utilidades. Entre módulos solo se importa por el barrel (`@/modules/{modulo}`), `shared` nunca importa de `modules`, los datos del servidor viven en TanStack Query y el estado de UI y sesión en Zustand. El módulo `auth` sirve de ejemplo completo.

```
src/
├── app/        # providers (incl. AppErrorBoundary), router, layouts, query-client, página 404
├── modules/    # auth, events, dashboard, participants, seating, attendance, chat, deliveries, integrations, api-reference, invitation, assistant, system
├── shared/     # api-client, components/ui (shadcn), constants/env, utils/cn, hooks, types
└── test/       # setup de Vitest, MSW (server + handlers), renderWithProviders
```

## Crear un proyecto desde la plantilla

1. En GitHub, pulsa **Use this template → Create a new repository**.
2. Clona el repositorio nuevo y usa Node 26 (`fnm use` lee `.node-version`).
3. Instala las dependencias:

   ```bash
   npm install
   ```

4. Copia las variables de entorno y ajústalas:

   ```bash
   cp .env.example .env
   ```

   Se validan al arrancar: si `VITE_API_URL` falta o no es una URL válida, la app muestra qué variable falla.

5. Arranca el servidor de desarrollo:

   ```bash
   npm run dev
   ```

## Crear un módulo nuevo

Ejemplo con un módulo `products`:

1. Crea `src/modules/products/` con las carpetas que necesites: `pages/`, `hooks/`, `services/`, `constants/`, `types/` y, si tiene estado de UI, `stores/`.
2. Define los schemas de Zod en `types/products.schemas.ts` (`productSchema`, …) y deriva los tipos con `z.infer` (`type Product = z.infer<typeof productSchema>`).
3. Crea el servicio en `services/products.service.ts` usando `apiClient` de `@/shared/api-client`, y valida cada respuesta con `.parse()`.
4. Crea el query key factory en `constants/products.keys.ts`:

   ```ts
   export const productKeys = {
     all: ['products'] as const,
     lists: () => [...productKeys.all, 'list'] as const,
     detail: (id: string) => [...productKeys.all, 'detail', id] as const,
   } as const
   ```

5. Crea los hooks de datos en `hooks/` (`useProducts` con `useQuery`, `useCreateProduct` con `useMutation`) usando esas keys.
6. Si hace falta estado de UI, crea `stores/products.store.ts` con un hook `useProducts{Proposito}Store` (p. ej. `useProductsFilterStore`), con selectores y `reset`. No guardes ahí datos del servidor.
7. Crea cada página como carpeta: `pages/product-list/product-list.tsx`, `product-list.styles.ts` e `index.ts`. Los formularios usan React Hook Form + `zodResolver`.
8. Exporta en `src/modules/products/index.ts` solo lo que otros deben usar (páginas, hooks, store, tipos).
9. Escribe `src/modules/products/README.md` con lo que posee el módulo, sus rutas y sus datos.
10. Registra la ruta en `src/app/router/AppRouter.tsx` importando la página desde `@/modules/products`, dentro de `ProtectedRoute` si requiere sesión.
11. Agrega tests junto al código (`*.test.ts(x)`) y, si llaman a la API, sus handlers de MSW en `src/test/msw/handlers.ts`.

## Agregar componentes de shadcn/ui

shadcn ya viene configurado (`components.json`). Los componentes se generan en `src/shared/components/ui/`:

```bash
npx shadcn@latest add <componente>
```

## Scripts

| Comando                | Descripción                                 |
| ---------------------- | ------------------------------------------- |
| `npm run dev`          | Servidor de desarrollo                      |
| `npm run build`        | Type-check y build de producción            |
| `npm run lint`         | Linting con oxlint                          |
| `npm run format`       | Formatea el proyecto con Oxfmt              |
| `npm run format:check` | Comprueba el formato sin modificar archivos |
| `npm test`             | Vitest en modo watch                        |
| `npm run test:run`     | Ejecuta los tests una vez (CI)              |
| `npm run preview`      | Previsualiza el build de producción         |
