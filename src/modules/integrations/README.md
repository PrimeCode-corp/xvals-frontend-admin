# Módulo `integrations`

Credenciales de WhatsApp Business (Meta Cloud API) y de correo (Mailtrap), con prueba de conexión.

## Rutas

| Ruta             | Página             | Acceso                    |
| ---------------- | ------------------ | ------------------------- |
| `/integraciones` | `IntegrationsPage` | Con sesión (`MainLayout`) |

## Datos

- WhatsApp: `GET/POST /waba/config/`, `POST /waba/test/` (`useWabaConfig`, `useSaveWabaConfig`, `useTestWaba`).
- Mailtrap: `GET/POST/DELETE /correo/config/`, `POST /correo/test/` (`useMailtrapConfig`, `useSaveMailtrapConfig`, `useDeleteMailtrapConfig`, `useTestMailtrap`).
- Las pruebas con `{ success: false }` se tratan como error y el resultado se muestra en la tarjeta. Los formularios se montan cuando la configuración ya cargó, con `defaultValues` completos.

## API pública (`index.ts`)

`IntegrationsPage`, `useWabaConfig`, `integrationsKeys`, `INTEGRATIONS_ROUTES`, `DEFAULT_WABA_TEMPLATE`, el tipo `WabaConfig`.
