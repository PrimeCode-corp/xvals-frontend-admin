# Módulo `auth`

Gestiona la sesión del usuario: inicio y cierre de sesión, token, usuario autenticado y protección de rutas.

## Rutas

| Ruta     | Página      | Acceso                         |
| -------- | ----------- | ------------------------------ |
| `/login` | `LoginPage` | Solo sin sesión (`GuestRoute`) |

## Componentes de ruta

- `ProtectedRoute`: sin token en `useAuthSessionStore`, redirige a `/login` con `replace` y guarda la ubicación de origen en `state.from`. Con token, renderiza `<Outlet />`.
- `GuestRoute`: con sesión, redirige a la ruta de origen (o a `/`). Sin sesión, renderiza `<Outlet />`.

Tras el login, `LoginPage` vuelve a la ruta de origen con `getRedirectPath` (`utils/redirect.ts`), que valida `location.state` con Zod.

## Login emulado (`VITE_AUTH_MOCK`)

Mientras el backend no tenga `POST /auth/login`, con `VITE_AUTH_MOCK=true` el login se resuelve en el navegador (`services/auth.mock.ts`): usuario `test` y contraseña `test` devuelven una sesión de prueba (`mock-token`); cualquier otra combinación falla con "Usuario o contraseña incorrectos". La página de login muestra un aviso con las credenciales. El resto del flujo (store, `ProtectedRoute`, `GuestRoute`, redirección) es el mismo que con el backend real. Sin la variable (o con `false`) se usa la API. Nunca la actives en producción.

## Datos

- **Servidor (TanStack Query):** `useLogin` (`useMutation`) llama a `authService.login` → `POST /auth/login` con `{ username, password }` (o el login emulado), y la respuesta se valida con `loginResponseSchema.parse()`. Las keys salen de `authKeys` (`constants/auth.keys.ts`). Los errores se notifican con un toast desde el `MutationCache` global.
- **Sesión (Zustand):** `useAuthSessionStore` (`stores/auth.store.ts`) guarda `token` y `user`, con `devtools` y `persist` (`auth-storage`). Expone `login`, `logout`, `reset` y selectores (`selectToken`, `selectUser`, `selectIsAuthenticated`, …).

El store guarda solo la identidad de la sesión que devuelve el login. Cualquier otro dato del servidor (perfil, permisos, etc.) va en queries de TanStack Query, no en el store.

## Schemas (`types/auth.schemas.ts`)

`userSchema`, `loginRequestSchema`, `loginResponseSchema` y `loginFormSchema`, con sus tipos `User`, `LoginRequest`, `LoginResponse` y `LoginFormValues` (`z.infer`).

## Integración con la app

`src/app/providers/AppProviders.tsx` conecta el api-client con este módulo:

- `setAuthTokenGetter` lee el token del store → header `Authorization: Bearer <token>`.
- `setUnauthorizedHandler` ante un 401 hace `logout()` y limpia la caché de queries.

## Tests

`auth.store.test.ts`, `auth.schemas.test.ts`, `useLogin.test.tsx` (MSW: éxito y 401), `ProtectedRoute.test.tsx` y `login.test.tsx`.

## API pública (`index.ts`)

`LoginPage`, `ProtectedRoute`, `GuestRoute`, `useLogin`, `useAuthSessionStore` + selectores, `authKeys`, `AUTH_ROUTES`, los schemas y los tipos `User`, `LoginRequest`, `LoginResponse`, `LoginFormValues`, `IAuthSessionState`.
