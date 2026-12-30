# Módulo `deliveries`

Envíos masivos de la invitación por correo e historial auditable de cada mensaje emitido.

## Rutas

| Ruta                          | Página           | Acceso                    |
| ----------------------------- | ---------------- | ------------------------- |
| `/quinceanos/:eventId/envios` | `DeliveriesPage` | Con sesión (`MainLayout`) |

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

- **Servidor:** `deliveriesService` → `GET /envios/`, `POST /invitados/enviar-masivo-correo/`. El historial sigue mostrando los envíos de WhatsApp ya emitidos (y los de Chat). `useDeliveries` usa `staleTime: 0` porque los envíos individuales se lanzan desde otros módulos. `useMassSend` invalida envíos, invitados y estado del sistema.
- El envío masivo es un formulario RHF (destinatarios y omitir ya enviados) y pide confirmación con un `AlertDialog` cuyo texto arma `getMassSendConfirmText` (`utils/`) según la elección.
  - **Destinatarios** (`destinatarios`): `todos` (invitados activos, hayan respondido o no) o `pendientes` (solo `estado=pendiente`).
  - **Omitir a quienes ya la recibieron** (`omitir_enviados`, desmarcado por defecto): marcado, salta a quienes ya tienen un correo enviado con éxito; desmarcado, se la reenvía (p. ej. recordatorio a pendientes).
  - Por defecto: `pendientes` sin omitir (a todos los pendientes, incluso a quienes ya la recibieron). El backend excluye siempre las invitaciones anuladas y los cancelados; con un backend anterior los filtros se ignoran.
- **UI (Zustand):** `useDeliveriesFiltersStore` (búsqueda, canal, resultado, página).

## API pública (`index.ts`)

`DeliveriesPage`, `useDeliveries`, `useMassSend`, `useDeliveriesFiltersStore`, `deliveriesKeys`, `DELIVERIES_ROUTES`, los schemas y tipos.
