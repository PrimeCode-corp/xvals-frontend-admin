# Módulo `chat`

Conversaciones de WhatsApp con cada invitado: historial, mensajes libres, envío de la plantilla oficial y respuestas simuladas para pruebas.

## Rutas

| Ruta    | Página     | Acceso                    |
| ------- | ---------- | ------------------------- |
| `/chat` | `ChatPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor:** `chatService` → `GET/POST /invitados/:id/mensajes/` y `POST /invitados/:id/simular-respuesta/`. Hooks `useChatMessages`, `useSendChatMessage`, `useSimulateReply`; keys en `chatKeys`. La lista de invitados y el envío de la plantilla vienen de `@/modules/participants`.
- **UI (Zustand):** `useChatConversationStore` guarda el invitado elegido y la búsqueda. Sin selección se abre el primero.

## API pública (`index.ts`)

`ChatPage`, `useChatMessages`, `useChatConversationStore`, `chatKeys`, `CHAT_ROUTES`, `chatMessageSchema` y el tipo `ChatMessage`.
