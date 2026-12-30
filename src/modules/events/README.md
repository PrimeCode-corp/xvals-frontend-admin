# Módulo `events`

Los quinceaños: listarlos, crearlos, editarlos, archivarlos o reabrirlos, eliminarlos y restaurarlos. También define cuál es el **evento activo**, del que dependen casi todas las páginas.

## Rutas

| Ruta                             | Página       | Acceso                                                        |
| -------------------------------- | ------------ | ------------------------------------------------------------- |
| `/quinceanos`                    | `EventsPage` | `events.view`; acciones según `permisos`                      |
| `/quinceanos/:eventId/<sección>` | (otras)      | Cada sección es la página de su módulo, montada por el router |

`/` y las rutas anteriores sin evento (`/participantes`, `/mesas`…) siguen funcionando: `ActiveEventRedirect` (`src/app/router/`) las lleva a la misma sección del evento activo o, si no hay, a la lista.

## Evento activo

- **Manda la URL.** Dentro de `/quinceanos/:eventId/…`, `useEventId()` da el id, y los demás módulos lo pasan a sus servicios (`?evento=<id>`, con `eventParams`) y a sus query keys. Dos pestañas pueden trabajar con eventos distintos.
- **Fuera de un evento** (Seguridad, Integraciones, la lista), `useActiveEvent()` usa el último abierto si todavía es visible, o el único que hay. Con varios y ninguno abierto antes es `null`: no se elige por el usuario, y el menú oculta las secciones del evento.
- `EventScope` (`src/app/router/`) envuelve las secciones: explica un evento ajeno o inexistente (404), recuerda el abierto y, al cambiar de evento, limpia filtros, búsquedas, la conversación del chat y el estado de la página.
- El selector del menú lateral (`EventSwitcher`, `src/app/layouts/components/`) cambia de evento sin salir de la sección.
- Para enlazar a otra sección del mismo evento, `useEventHref()`: `href('/envios')`.

## Un servicio nuevo que dependa del evento

1. Su primer parámetro es `eventId: EventId` y la petición lleva `params: eventParams(eventId)`, siempre en la URL, también en POST y PATCH.
2. La query key incluye `eventId`.
3. El hook lo toma de `useEventId()`.

Sin `?evento=`, el backend responde 400 `evento_requerido` a quien ve varios.

## Datos

- **Servidor (TanStack Query):** `eventsService` → `GET/POST /eventos/` y `GET/PATCH/DELETE /eventos/:id/`. Hooks: `useEvents`, `useEvent` (parte de la lista si ya cargó), `useCreateEvent`, `useUpdateEvent` (también `estado`; refresca todo el panel, porque el nombre y la fecha salen en la configuración) y `useDeleteEvent`.
- **Store:** `useEventsLastEventStore` guarda solo el id del último evento abierto (`localStorage`, clave `events-storage`).
- **Errores** (`EVENT_ERROR_REASONS`): 409 `limite_eventos` se explica en el formulario. Un 404 al editar, archivar, asignar, quitar al anfitrión o eliminar es que el evento dejó de ser de quien lo intenta, o ya no existe: el diálogo se cierra, un toast lo dice y sale de la lista. Al restaurar, `limite_eventos`, `planner_no_disponible`, `anfitrion_con_evento` y `anfitrion_no_disponible` dejan elegir a otra persona o a nadie.
- `planner` y `anfitrion` se leen así y se escriben con `planner_id` y `anfitrion_id` (`AssignPeopleDialog`, `UnlinkHostDialog`).
- **Desvincular:** con planner y anfitrión (`permisos.desvincular`), `UnlinkPeopleDialog` pregunta cuál de los dos lo conserva (`useUnlinkEvent` → `POST /eventos/:id/desvincular/ { conserva }`). `evento: null` es que quien lo pidió ya no lo ve: sale de la lista. Con anfitrión y sin planner sigue `UnlinkHostDialog`.
- **Solicitud de desvinculación:** el anfitrión no desvincula, lo pide (`useUnlinkRequest` → `POST /eventos/:id/{solicitar,reportar,rechazar}-desvinculacion/`, que responden con el evento). El planner la acepta con `UnlinkPeopleDialog` o la rechaza con una respuesta. Si se acepta, el quinceaños lo conserva el anfitrión: `permisos.conservar_planner` dice si el diálogo puede ofrecer al planner; en `false` no hay elección (409 `solicitud_del_anfitrion`). En cualquier momento, y una sola vez, el anfitrión puede reportarla a los administradores: desde entonces solo ellos la rechazan, aunque el planner todavía puede desvincular.
  - Llega en `evento.solicitud_desvinculacion` (`null` si no hay o ya se atendió). Solo viaja la última: no hay historial. Una `rechazada` con `reportada_en` la rechazaron los administradores. Al planner no le llega `reporte`.
  - Mientras siga viva (pendiente, reportada o rechazada solo por el planner), el planner no puede eliminar el evento: `permisos.eliminar` llega en `false` y el aviso le dice por qué. Si la solicitud llega con el diálogo de eliminar abierto (409 `solicitud_del_anfitrion`), se cierra con un toast.
  - Los botones salen de `permisos`. `utils/unlink-request.ts` redacta el estado para quien mira y dice si le toca actuar (`needsUnlinkAttention`).
  - Dónde se ve: `UnlinkRequestNotice` en la tarjeta y dentro del evento (`EventScope`: en todas las secciones para quien debe atenderla; para los demás, en el resumen), un contador en "Quinceaños" del menú lateral y, para el equipo, el filtro "Reportados" de la lista.
  - Si otra persona actuó antes (403, 404 o 409, `isOutdatedEventError`), el diálogo se cierra, un toast dice qué pasó y se vuelve a traer el evento.
- `invitacion_expirada`: pasó la fecha y los enlaces de los invitados ya no abren. No depende de `estado`.
- El estado `finalizado` se muestra como "Archivado". Es una etiqueta para ordenar: se pone y se quita a mano, no bloquea la edición ni libera cupo.
- El cupo del planner (`cuenta.eventos.total` de `limite`) cuenta todos sus eventos, activos y archivados.

## Eliminar y restaurar

- El borrado es recuperable y no depende de si tiene datos. `DeleteEventDialog` explica qué deja de funcionar y, con invitados, exige escribir el nombre.
- Con `cuenta.puede_restaurar_eventos`, la página muestra la vista "Eliminados" (`DeletedEvents`, `useDeletedEvents` → `GET /eventos/eliminados/`; `useRestoreEvent` → `POST /eventos/:id/restaurar/`). Restaurar devuelve el evento a quienes lo tenían.

## Enlaces de los invitados

- Los arma solo el backend: cada invitado trae `enlace_invitacion`. El formato (con o sin `uuid_publico`) depende del evento y el panel no lo interpreta.
- `enlace_disponible: false` (ausente equivale a `true`): todavía no hay un sitio que los abra. Lo avisan la tarjeta y `LinksUnavailableNotice`, en Participantes, Chat y Envíos. No bloquea los envíos: si el backend los rechazara (409 `enlace_no_disponible`), el error sale en el toast.

## Permisos

Los calcula el backend para el usuario con sesión, en cada evento (`evento.permisos`). Uno que no llega no está concedido.

- `useEventPermissions().can(...)` los traduce a capacidades (`EVENT_CAPABILITIES`: `participants.write` → `gestionar_invitados`, `deliveries.send` → `enviar`…) y responde también las globales del rol. Fuera de la lista de quinceaños es la única forma de consultarlos: no dupliques las reglas del backend.
- La tarjeta de cada evento lee `permisos` directamente: editar y archivar, eliminar, crear anfitrión, asignar responsables, desvincular y solicitar la desvinculación.
- Crear otro evento y el cupo del planner vienen en la cuenta (`eventos`), que se refresca tras crear, archivar, reabrir, eliminar o restaurar.
- `EventScope` espera a que cargue el evento: dentro de una sección los permisos ya se conocen.

## Dependencias

`@/modules/security` (`usePermissions`, `useAccount`, `useUsers`, `CreateUserDialog`). `settings`, `system`, `participants` y los demás módulos del evento importan este: aquí no se importan, para no crear un ciclo entre barrels.

## API pública (`index.ts`)

`EventsPage`, `UnlinkRequestNotice`, `needsUnlinkAttention`, `useEventId`, `useActiveEvent`, `useEventHref`, `useEventPermissions` (+ `PanelCapability`), `useEvents`, `useEvent`, `useEventsLastEventStore`, `eventParams`, `eventPath`, `eventSection`, `eventIdFromPath`, `isEventError`, `isEventNotFound`, `EVENT_ERROR_REASONS`, `eventsKeys`, `EVENTS_ROUTES`, `eventSchema` y los tipos `EventId`, `EventPermissions`, `EventStatus`, `QuinceEvent` y `UnlinkRequest`.
