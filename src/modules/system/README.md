# Módulo `system`

Estado del backend Django y de las integraciones (WhatsApp Business y correo). No tiene páginas: lo consumen el `MainLayout` (menú lateral y barra superior) y el módulo `dashboard`.

## Datos

- **Servidor (TanStack Query):** `useSystemStatus` llama a `systemService.getStatus` → `GET /status/`, validado con `systemStatusSchema`. Se refresca cada 60 s y sin reintentos; expone `apiOnline` (`false` si el request falla, salvo por un error del evento: ahí la API sí respondió).
- Los contadores son del evento activo (`useActiveEvent` de `@/modules/events`). Sin evento activo se pide con cualquiera de los visibles: el backend exige `?evento=` si hay varios y el estado de las integraciones es el mismo.
- Las mutaciones de otros módulos que cambian el estado (invitados, credenciales) invalidan `systemKeys.statuses()` (todos los eventos).

## Schemas (`types/system.schemas.ts`)

`systemStatusSchema` → `SystemStatus`: `database`, `waba`, `correo` y `stats.total_invitados`.

## API pública (`index.ts`)

`useSystemStatus`, `systemKeys`, `systemStatusSchema` y el tipo `SystemStatus`.
