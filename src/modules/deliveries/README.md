# Módulo `deliveries`

Envíos masivos de la invitación (WhatsApp o correo) e historial auditable de cada mensaje emitido.

## Rutas

| Ruta      | Página           | Acceso                    |
| --------- | ---------------- | ------------------------- |
| `/envios` | `DeliveriesPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor:** `deliveriesService` → `GET /envios/`, `POST /invitados/enviar-masivo-waba/` y `/enviar-masivo-correo/`. `useDeliveries` usa `staleTime: 0` porque los envíos individuales se lanzan desde otros módulos. `useMassSend` invalida envíos, invitados y estado del sistema.
- El envío masivo es un formulario RHF (canal + modo texto) y pide confirmación con un `AlertDialog`.
- **UI (Zustand):** `useDeliveriesFiltersStore` (búsqueda, canal, resultado, página).

## API pública (`index.ts`)

`DeliveriesPage`, `useDeliveries`, `useMassSend`, `useDeliveriesFiltersStore`, `deliveriesKeys`, `DELIVERIES_ROUTES`, los schemas y tipos.
