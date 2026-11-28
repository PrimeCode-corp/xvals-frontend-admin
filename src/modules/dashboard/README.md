# Módulo `dashboard`

Resumen del evento: KPIs de invitados y pases, distribución de confirmaciones, envíos por canal, estado del sistema, últimas respuestas y accesos rápidos.

## Rutas

| Ruta | Página          | Acceso                    |
| ---- | --------------- | ------------------------- |
| `/`  | `DashboardPage` | Con sesión (`MainLayout`) |

## Datos

No tiene services propios: lee `useParticipants` (`@/modules/participants`) y `useSystemStatus` (`@/modules/system`). Los cálculos están en `utils/dashboard-stats.ts`.

## API pública (`index.ts`)

`DashboardPage`, `DASHBOARD_ROUTES`.
