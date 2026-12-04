# Módulo `integrations`

Credenciales de WhatsApp Business (Meta Cloud API) y de correo (Mailtrap), con prueba de conexión.

## Rutas

| Ruta             | Página             | Acceso                    |
| ---------------- | ------------------ | ------------------------- |
| `/integraciones` | `IntegrationsPage` | Con sesión (`MainLayout`) |

## Datos

- WhatsApp: `GET/POST /waba/config/`, `POST /waba/test/` (`useWabaConfig`, `useSaveWabaConfig`, `useTestWaba`).
- Mailtrap: `GET/POST/DELETE /correo/config/`, `POST /correo/test/` (`useMailtrapConfig`, `useSaveMailtrapConfig`, `useDeleteMailtrapConfig`, `useTestMailtrap`).
- **Los tokens son de solo escritura** (WhatsApp y Mailtrap): el backend nunca los devuelve, solo `has_token` y el enmascarado (`access_token_masked` / `api_token_masked`). El campo arranca vacío; vacío = conservar el guardado (WhatsApp omite `access_token` del POST; es obligatorio solo si no hay uno guardado). "Probar conexión" sin token nuevo usa el guardado. Tras guardar, el formulario se reinicia y el token escrito deja de verse.
- Las pruebas con `{ success: false }` se tratan como error y el resultado se muestra en la tarjeta. Los formularios se montan cuando la configuración ya cargó, con `defaultValues` completos.

## API pública (`index.ts`)

`IntegrationsPage`, `useWabaConfig`, `integrationsKeys`, `INTEGRATIONS_ROUTES`, `DEFAULT_WABA_TEMPLATE`, el tipo `WabaConfig`.
