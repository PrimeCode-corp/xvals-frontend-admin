# Módulo `assistant`

Asistente virtual de XVals: un chat para consultar estadísticas de invitados, el estado de WhatsApp (WABA) o cómo enviar invitaciones. Migrado de `ChatWidget.jsx`.

## Dónde se usa

No tiene rutas. `AssistantLauncher` (botón flotante + chat) se monta en `MainLayout`, así que está en todas las páginas privadas. `AssistantChat` también se puede usar incrustado (`floating={false}`).

Con el chat de invitados apagado (`chat.use` no concedido, llega como `chatEnabled`), no sugiere "Simular mensaje de WhatsApp". Las sugerencias siguientes vienen del backend.

## Datos

- **Servidor (TanStack Query):** `useAskAssistant` (`useMutation`) → `assistantService.ask` → `POST /chat/` con `{ message }`, validado con `assistantReplySchema` (`{ reply, suggestions? }`). Usa `meta: { skipErrorToast: true }`: si falla, el error aparece como respuesta dentro del chat en lugar del toast global.
- **Conversación:** estado local de `AssistantChat` (solo existe en el navegador). Al cerrar el chat flotante queda montado y oculto, así se conserva.
- **UI (Zustand):** `useAssistantWidgetStore` guarda si el chat flotante está abierto.

Las respuestas admiten un markdown mínimo (`**negrita**` y `` `código` ``), en `utils/format-message.ts`.

## API pública (`index.ts`)

`AssistantChat`, `AssistantLauncher`, `useAskAssistant`, `useAssistantWidgetStore`, `assistantKeys`, los schemas y tipos.
