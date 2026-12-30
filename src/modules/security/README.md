# Módulo `security`

Página de seguridad: la cuenta del usuario con sesión (sus datos, la contraseña, la verificación en dos pasos y las sesiones abiertas) y, para superadmin y administrador, la gestión de usuarios. También expone `usePermissions`, la lectura del rol que usan el resto de módulos y la capa app.

## Rutas

| Ruta         | Página         | Acceso                                    |
| ------------ | -------------- | ----------------------------------------- |
| `/seguridad` | `SecurityPage` | Privada (`ProtectedRoute` + `MainLayout`) |

Entrada en el menú lateral ("Configuración → Seguridad", icono `ShieldCheck`) y en el bloque de usuario del pie del menú (avatar + nombre), junto a "Cerrar sesión".

Con algún rol en `roles_asignables` la página tiene dos pestañas, "Mi cuenta" y "Usuarios"; sin ninguno (anfitrión, cliente) solo muestra la cuenta, sin pestañas.

## Secciones (`pages/security/components/`)

- **Mis datos** (`AccountCard`): usuario, rol (`ROLE_LABELS`: Superadministrador / Administrador / Planner / Anfitrión / Cliente), fecha de registro y último acceso, de solo lectura. Edita nombres, apellidos y correo; al cambiar el correo (sin distinguir mayúsculas, como el backend) aparece "Contraseña actual" y se envía con el PATCH. En el cliente se valida en el mismo orden que el backend: correo no vacío y después contraseña presente. `400 errores.{campo}` va al campo. Con `email_editable: false` (dos pasos activo) el correo va en solo lectura, no se envía, y una nota explica cómo cambiarlo (desactivar primero, o pedirlo a otro administrador si es obligatoria).
- **Contraseña** (`PasswordCard`): actual, nueva (distinta de la actual) y confirmación (`PasswordInput`). Muestra `password_cambiada_en`. Tras el 200, toast con el `mensaje` y cuántas otras sesiones se cerraron; la sesión actual sigue.
- **Verificación en dos pasos** (`TwoFactorCard`): estado (Activa / Inactiva / Obligatoria por la organización) y destino enmascarado.
  - Activar: `solicitar` → `EnableTwoFactorForm` con `OtpCodeInput`, vencimiento del código y "Reenviar código" con cuenta regresiva → `confirmar`. `400 codigo_incorrecto` va al campo con los intentos; `410 codigo_vencido` (también cuando se agotan los intentos) limpia el campo y habilita reenviar. `409 ya_activo` / `sin_correo` refrescan la cuenta.
  - Desactivar: `DisableTwoFactorDialog` (AlertDialog) pide la contraseña actual. `409 obligatorio` refresca la cuenta.
  - Si `obligatorio`, no hay opción de desactivar. Si no está `disponible` (sin correo), explica que primero hay que registrar uno.
- **Sesiones activas** (`SessionsCard`): dispositivo, IP (o "desconocida"), inicio, última actividad (si nunca renovó el token, la fecha de inicio) y "Esta sesión". Cerrar una (con confirmación, nunca la actual) y "Cerrar las demás sesiones". Un 404 al cerrar (ya estaba cerrada) avisa con un toast informativo y refresca la lista.

- **Usuarios** (`UsersCard`, pestaña "Usuarios"): tabla con nombre, usuario, correo, rol, estado (Activo / Invitado / Desactivado), último acceso, dos pasos y, solo para superadmin (`users.view-creator`), "Creado por". La fila propia (`es_yo`, `puede_editar: false`) no tiene acciones: un botón lleva a "Mi cuenta". El resto, según `puede_editar`, con menú:
  - **Nuevo usuario** (`CreateUserDialog`): usuario (formato de Django, máx. 150), nombres y apellidos (máx. 150), correo obligatorio y rol (`roles_asignables`). Un anfitrión puede ir ligado a un quinceaños sin anfitrión; sin `puede_crear_anfitrion_sin_evento` en la cuenta es obligatorio. Los quinceaños los pasa el router (`hostEvents`), porque `events` importa este módulo. Con `hostOf` crea al anfitrión de un evento concreto (lo usa la lista de quinceaños). Con `invitacion.enviada: false`, toast de aviso con "Reenviar".
  - **Editar datos** (`EditUserDialog`): el correo solo se envía si cambió. Si el usuario estaba "invitado", el enlace anterior deja de servir y el toast ofrece "Reenviar invitación".
  - **Cambiar rol** (`ChangeRoleDialog`, solo superadmin): el diálogo es la confirmación (avisa que se cierran sus sesiones); el rol solo se envía desde aquí, nunca en la edición de datos.
  - **Reenviar invitación** (solo "invitado"): enviada, envío fallido con "Reintentar", 429 con la espera en m:ss y 409 `ya_activo` (`useResendInvitationAction`).
  - **Cerrar sus sesiones** y **Desactivar** piden confirmación; **Reactivar** no. Cada acción sigue el permiso que trae el usuario: `puede_editar`, `puede_desactivar` (también reactivar) y `puede_cerrar_sesiones`. No hay borrado.

### Permisos por rol

- **Por rol, solo lo global.** `ROLE_CAPABILITIES` (`@/shared/permissions`) dice qué secciones ve cada rol y lo que no depende de un evento: integraciones, referencia de API, cambiar roles.
- **Por evento, lo decide el backend.** Escribir invitados, enviar, chat, asistente, ajustes… vienen en `evento.permisos`: los da `useEventPermissions()` de `@/modules/events`, que también responde lo global. Es el que usan las páginas de un evento, el menú y `RequirePermission`.
- **De la cuenta:** `roles_asignables` (qué roles puede dar; vacío = sin pestaña Usuarios) y `eventos` (si puede crear otro y su cupo). Si no llegan, nada está permitido.
- `usePermissions()` (este módulo, porque la cuenta es la fuente de verdad) da `role`, `isPending` y `can(capacidad)`. El rol sale de la cuenta (`GET /cuenta/`) y, mientras carga, del `user.rol` que guardó el login. Una sesión guardada antes de los roles no trae `rol`: queda pendiente (no se asume superadmin) hasta que llega la cuenta.
- `cliente` está en retirada: solo lectura y ya no se puede asignar.
- **Rol desconocido:** las respuestas de la API usan `apiRoleSchema`: un rol que el panel no conoce se lee como `desconocido`, sin ningún permiso, en lugar de romper el login, la cuenta o la lista. Los formularios usan `roleSchema`, que es estricto.
- Lo usan la navegación (`visibleNavGroups`), el guard de rutas (`RequirePermission` en `src/app/router/`), el asistente de la barra superior y los botones de cada página. No hay comparaciones de rol sueltas en las páginas.
- **Rutas no permitidas:** se quedan en su URL y muestran "No tienes acceso a esta sección" dentro del layout, con un botón al resumen, en lugar de redirigir en silencio: quien llega desde un enlace guardado entiende por qué no ve la página. Mientras el rol está pendiente, "Cargando permisos…".
- Un 403 (`sin_permiso`) no cierra la sesión: el mensaje va al toast global o al formulario.

### Errores

- Errores por campo: `applyServerFieldErrors` (`utils/server-errors.ts`) lleva `errores` al formulario con `setError`. A `password_actual` le suma los intentos restantes (`intentos_restantes`, en la raíz) cuando quedan 3 o menos, el mismo criterio que el login.
- 429 (`reintentar_en`): `useRetryLock` muestra `RetryAfterNotice` con cuenta regresiva y deshabilita el envío de ese formulario mientras dure. En `password_actual` es un contador aparte del bloqueo del login: no cierra la sesión.
- Las mutaciones con formulario usan `meta: { skipErrorToast: true }` y muestran el error en la tarjeta. "Cerrar las demás" deja el toast global; cerrar una avisa desde la tarjeta para distinguir el 404.
- Las rutas son `/cuenta/*`, no `/auth/*`: un 401 aquí renueva la sesión como cualquier otra petición del panel.

## Datos

- **Servidor (TanStack Query):** `useAccount` (`GET /cuenta/`), `useActiveSessions` (`GET /cuenta/sesiones/`) y `useUsers` (`GET /usuarios/`). Usuarios: `useCreateUser` y `useUpdateUser` escriben en la lista el usuario devuelto (y refrescan la cuenta si es el propio); `useResendInvitation` y `useCloseUserSessions` (`hooks/useUserMutations.ts`). Mutaciones: `useUpdateAccount`, `useConfirmTwoFactor` y `useDisableTwoFactor` escriben la cuenta devuelta con `setQueryData`; `useChangePassword` invalida cuenta y sesiones; `useCloseSession` y `useCloseOtherSessions` invalidan las sesiones. Keys en `securityKeys`.
- **Sin store propio:** todo es estado del servidor o local de cada formulario.

### Nombre del usuario en el layout

El menú lateral muestra `useAccount().data.name`, con fallback a `user.name` del store de sesión (la identidad que guardó el login) mientras la cuenta carga. Al editar Mis datos, `useUpdateAccount` escribe la cuenta nueva en la caché y el menú se actualiza sin tocar el store: la respuesta del servidor no se copia a Zustand. El store de sesión sigue con la identidad del login, que solo se usa como respaldo.

## Schemas (`types/security.schemas.ts`)

`accountSchema` (`email` puede ser `""`), `twoFactorStatusSchema`, `activeSessionSchema`, respuestas de contraseña, 2FA y sesiones, y los de formulario (`accountFormSchema`, `changePasswordFormSchema`, `twoFactorCodeFormSchema`, `currentPasswordFormSchema`). Tipos con `z.infer`. Los errores usan `apiErrorSchema` de `@/shared/api-client`.

### Por qué los usuarios viven en este módulo

La gestión de usuarios solo se usa en `/seguridad` y depende de `usePermissions`, que ya está aquí. Un módulo `users` aparte tendría que importar `security` (permisos) y `security` a él (la pestaña), un ciclo entre barrels. Si aparece otra página que la use, se promueve.

## Piezas compartidas con `auth`

Promovidas a `shared` al aparecer este segundo consumidor: `PasswordInput`, `OtpCodeInput`, `RetryAfterNotice` (`shared/components/`), `useCountdown` (`shared/hooks/use-countdown.ts`), `formatCountdown` (`shared/utils/format-countdown.ts`) y `parseApiError` / `getRetryAfter` / `getNestedFieldErrors` / `API_ERROR_REASONS` (`shared/api-client`).

## Tests

`components/UsersCard.test.tsx` (superadmin: listar, fila propia, crear con rol, validación y 400 por campo, invitación no enviada, reenviar y 429, correo de un invitado, cambiar rol, desactivar y reactivar, cerrar sesiones, 403 sin cerrar sesión; administrador sin cambiar roles ni "Creado por"; planner sin suspender; cliente sin pestaña de usuarios), `security.test.tsx` (cargar y editar datos, correo con contraseña e intentos, correo en uso; contraseña ok / actual incorrecta / nueva rechazada / 429; 2FA activar / código incorrecto / vencido / desactivar / obligatoria / sin correo; listar, cerrar una y cerrar las demás sesiones) y, en `AppRouter.test.tsx`, el nombre del menú tras editar Mis datos.

## API pública (`index.ts`)

`SecurityPage`, `CreateUserDialog` (+ `IHostEvent`), `useUsers`, `useAccount`, `usePermissions` (+ `IPermissions`), `securityKeys`, `SECURITY_ROUTES`, `accountSchema`, `activeSessionSchema` y los tipos `Account`, `ActiveSession`, `ManagedUser`, `TwoFactorStatus`.
