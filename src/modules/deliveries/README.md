# Módulo `deliveries`

Envíos masivos de la invitación por correo e historial auditable de cada mensaje emitido.

## Rutas

| Ruta                          | Página           | Acceso                    |
| ----------------------------- | ---------------- | ------------------------- |
| `/quinceanos/:eventId/envios` | `DeliveriesPage` | Con sesión (`MainLayout`) |

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

- **Servidor:** `deliveriesService` → `GET /envios/`, `POST /invitados/enviar-masivo-correo/`. El historial sigue mostrando los envíos de WhatsApp ya emitidos (y los de Chat). `useDeliveries` usa `staleTime: 0` porque los envíos individuales se lanzan desde otros módulos. `useMassSend` envía por tandas (`useSendBatch` de `@/modules/participants`; ver su README) e invalida envíos, invitados y estado del sistema.
- El envío masivo es un formulario RHF (destinatarios y omitir ya enviados) y pide confirmación con un `AlertDialog` cuyo texto arma `getMassSendConfirmText` (`utils/`) según la elección.
  - **Destinatarios** (`destinatarios`): `todos` (invitados activos, hayan respondido o no) o `pendientes` (solo `estado=pendiente`).
  - **Omitir a quienes ya la recibieron** (`omitir_enviados`, marcado por defecto): salta a quienes ya tienen un correo enviado con éxito. Desmarcado, se la reenvía (p. ej. recordatorio a pendientes) y la confirmación dice a cuántos les llegará otra vez (`countResends`, según el último correo de cada invitado).
  - Por defecto: `pendientes` que aún no la recibieron. Si no queda nadie, el resumen lo explica. El backend excluye siempre las invitaciones anuladas y los cancelados; con un backend anterior los filtros se ignoran.
  - "Reintentar los fallidos" abre otro envío solo a ellos (`invitado_ids`, `omitir_enviados: false`); a los dudosos no.
- **Envíos sin terminar** (`PendingBatchesCard`, `usePendingBatches` → `GET /envios/lotes/`): los de las últimas 24 h que quedaron a medias, de cualquier tipo, con "Continuar". Se consulta al entrar y no mientras se continúa uno; el que ya maneja "Envío masivo" no se repite.
- El historial muestra junto al nombre la referencia del invitado (`invitado_referencia`) y su buscador la encuentra, sola o completa (`matchesReference`).
- **UI (Zustand):** `useDeliveriesFiltersStore` (búsqueda, canal, resultado, página).

## API pública (`index.ts`)

`DeliveriesPage`, `useDeliveries`, `useMassSend`, `useDeliveriesFiltersStore`, `deliveriesKeys`, `DELIVERIES_ROUTES`, los schemas y tipos.
