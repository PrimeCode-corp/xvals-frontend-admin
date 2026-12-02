# Módulo `settings`

Configuración general del evento. Hoy: si se solicita el DNI de los participantes.

## Rutas

| Ruta             | Página         | Acceso                    |
| ---------------- | -------------- | ------------------------- |
| `/configuracion` | `SettingsPage` | Con sesión (`MainLayout`) |

## Datos

- **Servidor (TanStack Query):** `settingsService` → `GET/PATCH /configuracion/` (`{ solicitar_dni, actualizado_en }`), validado con `appSettingsSchema`. Hooks: `useAppSettings`, `useUpdateAppSettings`.
- `useRequireDni()` devuelve `solicitar_dni` (`true` mientras carga, que es el valor por defecto del backend). Lo usa `participants` para mostrar u ocultar el DNI en formularios, tabla, vista previa e importación.
- Con `solicitar_dni = false` el backend ignora el DNI que se envíe y lo devuelve en `null`; los guardados no se borran. Al guardar, se refrescan todas las demás queries.

## API pública (`index.ts`)

`SettingsPage`, `useAppSettings`, `useRequireDni`, `useUpdateAppSettings`, `settingsKeys`, `SETTINGS_ROUTES`, `appSettingsSchema` y los tipos `AppSettings`, `UpdateAppSettingsRequest`.
