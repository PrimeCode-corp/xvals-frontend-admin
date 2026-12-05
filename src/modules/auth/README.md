# Módulo `auth`

Gestiona la sesión del usuario: login (con 2FA por correo opcional), renovación con refresh token, cierre de sesión, recuperación de contraseña y protección de rutas.

## Rutas

| Ruta                  | Página               | Acceso                         |
| --------------------- | -------------------- | ------------------------------ |
| `/login`              | `LoginPage`          | Solo sin sesión (`GuestRoute`) |
| `/recuperar`          | `ForgotPasswordPage` | Solo sin sesión (`GuestRoute`) |
| `/restablecer/:token` | `ResetPasswordPage`  | Con o sin sesión (por token)   |

Las tres usan `AuthShell` (`components/`): fondo ciruela y tarjeta marfil con el ícono de XVals.

## Componentes de ruta

- `ProtectedRoute`: sin token en `useAuthSessionStore`, redirige a `/login` con `replace` y guarda la ubicación de origen en `state.from`. Con token, renderiza `<Outlet />`.
- `GuestRoute`: con sesión, redirige a la ruta de origen (o a `/`). Sin sesión, renderiza `<Outlet />`.

Tras el login, `LoginPage` vuelve a la ruta de origen con `getRedirectPath` (`utils/redirect.ts`), que valida `location.state` con Zod. El paso 2FA vive dentro de la misma página, así que `state.from` se conserva.

## Flujos

### Login (`/login`)

- **Paso 1 – usuario y contraseña** (`CredentialsStep`): foco inicial en usuario, mostrar/ocultar contraseña (`PasswordInput`), Spinner al enviar, enlace a `/recuperar`.
  - `401 { error, intentos_restantes }` → error en el formulario; con 3 intentos o menos se avisa cuántos quedan.
  - `429 { motivo: "cuenta_bloqueada" | "demasiadas_solicitudes", reintentar_en }` → `RetryAfterNotice` con cuenta regresiva y botón deshabilitado hasta que termine.
  - `200 { requiere_2fa: true, desafio, destino, expira_en, reenviar_en }` → paso 2.
  - `502 envio_fallido` → error en el formulario.
- **Paso 2 – código por correo** (`TwoFactorStep`): 6 dígitos (`autocomplete="one-time-code"`, `inputMode="numeric"`, pegar con espacios o guiones), destino enmascarado, vencimiento del código, "Reenviar código" con cuenta regresiva y "Volver".
  - `400 codigo_incorrecto` → error en el campo con `intentos_restantes` tal cual llega.
  - `410 desafio_vencido` o `502 envio_fallido` (al reenviar) → vuelve al paso 1 con aviso, conservando el usuario.
  - `429 cuenta_bloqueada` (verificar o reenviar) → vuelve al paso 1 mostrando el bloqueo.
  - `429 demasiadas_solicitudes` → espera dentro del paso 2.
- Avisos en el paso 1: "Tu sesión expiró" (`logoutReason === 'expired'`) y contraseña restablecida (`state.notice`).

Los errores se distinguen por `motivo`, no por el status: `parseApiError` y `getRetryAfter` de `@/shared/api-client`, y `AUTH_ERROR_REASONS` (`utils/auth-errors.ts`).

### Recuperar contraseña (`/recuperar`)

`POST /auth/password/olvide { identificador }` (usuario o correo) → siempre `200 { mensaje }`; se muestra ese mensaje genérico.

### Restablecer contraseña (`/restablecer/:token`)

Al entrar valida el token (`POST /auth/password/validar` → `{valido, tipo, username}`). Con `tipo: "invitacion"` (alta de un usuario desde Seguridad, enlace de 72 h) el título es "Crea tu contraseña", sin el aviso de cerrar sesiones, y al guardar el login muestra `notice: 'invitation-accepted'`. Sin `tipo` se trata como recuperación. Si viene `username`, se muestra con qué usuario entrará. `410 enlace_vencido` → pantalla para pedir otro enlace. Con token válido pide contraseña y confirmación; `POST /auth/password/restablecer`:

- `400 { errores: { password: [...] } }` → error en el campo (`getAuthFieldErrors` + `setError`); el enlace sigue sirviendo.
- `410` → pantalla de enlace vencido.
- `200` → el backend revoca todas las sesiones del usuario, así que se cierra también la local (`logout()` sin motivo) y se va a `/login` con `state: { notice: 'password-reset' }`.

La ruta está fuera de `GuestRoute`: el enlace del correo funciona aunque haya una sesión abierta.

### Sesión y refresh token

- El login, el 2FA y el refresh devuelven `token` (1 h), `refresh_token` (rotado en cada refresh) y sus vencimientos. `useAuthSessionStore.login(session)` los guarda (persistidos en `auth-storage`).
- **Renovación silenciosa** (`utils/session.ts` → `refreshSession`): el `apiClient` la llama ante un 401 de cualquier ruta que no sea `/auth/*`, una sola vez a la vez (single-flight), y reintenta la petición una vez. Si el refresh responde 400/401/403/410, la capa app hace `logout('expired')`; si falla por red, 429 o 5xx, la petición falla pero la sesión se conserva.
- **Varias pestañas:** `refreshSession` usa `navigator.locks` (`xvals-auth-refresh`) y relee `localStorage` antes de renovar: si otra pestaña ya renovó, reusa su token sin gastar el refresh rotado. `syncSessionAcrossTabs` escucha el evento `storage`, así que login, renovación y logout se propagan a las demás pestañas.
- **Logout** (`useLogout`, botón "Cerrar sesión" del menú lateral): `POST /auth/logout { refresh_token }` best effort; la sesión local se cierra aunque falle.

## Datos

- **Servidor (TanStack Query):** `useLogin`, `useVerifyTwoFactor`, `useResendTwoFactor`, `useLogout`, `useForgotPassword`, `useResetPassword` (`useMutation`) y `useValidateResetToken` (`useQuery`), todos sobre `authService`. Las keys salen de `authKeys`. Las mutaciones de login, 2FA, logout y restablecer usan `meta: { skipErrorToast: true }` porque muestran el error en el formulario; `useForgotPassword` deja el toast global (solo puede fallar por red o 429).
- **Sesión (Zustand):** `useAuthSessionStore` guarda `token`, `refreshToken`, `expiresAt`, `refreshExpiresAt`, `user` y `logoutReason` (este último no se persiste). Expone `login`, `logout(reason?)`, `reset` y selectores.
- Piezas en `shared` (las usa también el módulo `security`): `PasswordInput`, `OtpCodeInput`, `RetryAfterNotice`, `useCountdown` y `formatCountdown`.

El store guarda solo la identidad de la sesión. Cualquier otro dato del servidor va en queries de TanStack Query.

## Schemas (`types/auth.schemas.ts`)

`userSchema` (`email` acepta un correo válido o `""`: usuarios sin correo; `rol` opcional, ver `usePermissions` en `security`), `validateResetTokenResponseSchema` (`tipo` y `username` opcionales), `sessionSchema`, `twoFactorChallengeSchema`, `loginResponseSchema` (unión de ambos por `requiere_2fa`), `resendCodeResponseSchema` y los de formulario (`loginFormSchema`, `twoFactorFormSchema`, `forgotPasswordFormSchema`, `resetPasswordFormSchema`). Tipos con `z.infer`.

## Integración con la app

`src/app/providers/session.ts` (`connectSession`, llamado desde `AppProviders`):

- `setAuthTokenGetter` → header `Authorization: Bearer <token>`.
- `setSessionRefresher(refreshSession)` → renovación ante 401.
- `setUnauthorizedHandler` → `logout('expired')` si la sesión no se pudo renovar.
- Suscripción al store: cuando el token pasa a `null` (aquí o en otra pestaña) se limpia la caché de queries.

## Tests

`auth.store.test.ts`, `auth.schemas.test.ts`, `useLogin.test.tsx`, `useLogout.test.tsx`, `ProtectedRoute.test.tsx`, `login.test.tsx` (ok, 401, intentos, bloqueo, 2FA ok / código incorrecto / vencido / bloqueo / reenviar / 502), `forgot-password.test.tsx`, `reset-password.test.tsx`, `countdown.test.ts` y, en la capa app, `session.test.ts` (refresh + reintento, single-flight, refresh fallido, 429, 401 de `/auth/*`, varias pestañas).

## API pública (`index.ts`)

Páginas (`LoginPage`, `ForgotPasswordPage`, `ResetPasswordPage`), `ProtectedRoute`, `GuestRoute`, `useLogin`, `useLogout`, `refreshSession`, `syncSessionAcrossTabs`, `useAuthSessionStore` + selectores, `authKeys`, `AUTH_ROUTES`, schemas y tipos (`User`, `Session`, `TwoFactorChallenge`, `LoginRequest`, `LoginResponse`, `LoginFormValues`, `IAuthSessionState`, `LogoutReason`).
