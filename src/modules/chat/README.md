# Módulo `chat`

Conversaciones de WhatsApp con cada invitado: historial, mensajes libres, envío de la plantilla oficial y respuestas simuladas para pruebas.

## Rutas

| Ruta                        | Página     | Acceso                    |
| --------------------------- | ---------- | ------------------------- |
| `/quinceanos/:eventId/chat` | `ChatPage` | Con sesión (`MainLayout`) |

## Datos

Todo es del evento de la URL (`useEventId` de `@/modules/events`): cada petición lleva `?evento=<id>` y las query keys, su id.

- **Servidor:** `chatService` → `GET/POST /invitados/:id/mensajes/` y `POST /invitados/:id/simular-respuesta/`. Hooks `useChatMessages`, `useSendChatMessage`, `useSimulateReply`; keys en `chatKeys`. La lista de invitados y el envío de la plantilla vienen de `@/modules/participants`.
- **Datos retirados** (`anonimizado`): se ve el historial, pero no se le puede escribir, invitar ni simular su respuesta.
- **UI (Zustand):** `useChatConversationStore` guarda el invitado elegido y la búsqueda. Sin selección se abre el primero.

## API pública (`index.ts`)

`ChatPage`, `useChatMessages`, `useChatConversationStore`, `chatKeys`, `CHAT_ROUTES`, `chatMessageSchema` y el tipo `ChatMessage`.
