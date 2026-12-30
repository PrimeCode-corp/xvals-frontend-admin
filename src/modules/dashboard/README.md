# Módulo `dashboard`

Resumen del evento: KPIs en pases e invitados, distribución de confirmaciones, envíos por canal, estado del sistema, últimas respuestas y accesos rápidos.

## Rutas

| Ruta                   | Página          | Acceso                    |
| ---------------------- | --------------- | ------------------------- |
| `/quinceanos/:eventId` | `DashboardPage` | Con sesión (`MainLayout`) |

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

No tiene services propios: lee `useParticipants` (`@/modules/participants`) y `useSystemStatus` (`@/modules/system`). Los cálculos están en `utils/dashboard-stats.ts`. Los invitados cancelados no cuentan en los totales, los pases, los porcentajes ni los envíos por canal.

### Pases e invitados

Los números grandes son pases (titular + extra asignados) y al lado va siempre cuántos invitados son. "Confirmados", "Pendientes" y "No asistirán" salen de `passCounts` (`summarizeParticipants`), igual que los filtros de Participantes: la misma etiqueta da el mismo número en las dos pantallas.

| Dato                             | Número                                       | Secundario                                         |
| -------------------------------- | -------------------------------------------- | -------------------------------------------------- |
| Pases totales                    | `totalPasses`                                | Invitados y pases extra                            |
| Confirmados                      | `passCounts.confirmado`                      | Invitados, pases extra y % sobre los pases totales |
| Tasa de respuesta                | % de **invitados** que respondieron          | "N de M respondieron"                              |
| Pendientes                       | `passCounts.pendiente`                       | Invitados sin responder y pases extra              |
| Estado de confirmaciones (barra) | Pases por estado y % sobre los pases totales | Invitados por estado                               |

- La tasa de respuesta no va en pases: hay una respuesta por invitación.
- El total es `totalPasses`, no `passCounts.todos`, que incluye a los cancelados.
- `pases_confirmados` (lo marcado en el panel) no se muestra aquí, para no tener dos cifras distintas de "confirmados". Se ve por invitado en la vista previa y al editarlo.

## API pública (`index.ts`)

`DashboardPage`, `DASHBOARD_ROUTES`.
