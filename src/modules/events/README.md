# Módulo `events`

Los quinceaños: listarlos, crearlos, editarlos, archivarlos o reabrirlos, eliminarlos y restaurarlos. También define cuál es el **evento activo**, del que dependen casi todas las páginas.

## Rutas

| Ruta                                  | Página              | Acceso                                                        |
| ------------------------------------- | ------------------- | ------------------------------------------------------------- |
| `/quinceanos`                         | `EventsPage`        | `events.view`; acciones según `permisos`                      |
| `/quinceanos/:eventId/invitacion-web` | `WebInvitationPage` | `web-invitation.view` (cualquiera de sus dos permisos)        |
| `/quinceanos/:eventId/<sección>`      | (otras)             | Cada sección es la página de su módulo, montada por el router |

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
- **Formulario** (`EventFormDialog`): además de los datos del quinceaños, el contenido que muestra su tarjeta. Al editar se envía solo lo que cambió (`toEventChanges`).
  - Familia, lugar y referencia los ve cualquiera que tenga el enlace de una invitación. El regalo, solo tras verificar el código, y solo si hay texto o número de Yape: `regalo_modo` nace en `opcional` y por sí solo no muestra nada.
  - `yape_numero` se escribe con o sin +51, espacios y guiones, y vuelve con 9 dígitos. Un titular necesita número, salvo que ya estuviera guardado sin él y no se toque el Yape.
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
- **Referencia** (`referencia`): 4 caracteres que asigna el backend, únicos entre todos los quinceaños, para soporte. Solo lectura: se ve en la tarjeta ("Ref. KX7M"), también en la de un eliminado, y al editar, y nunca se envía. Va delante de la de cada invitado ("KX7M-4F2K", `fullReference` y `matchesReference` de `shared/utils/reference`; `useEventReference` da la del abierto). No es `lugar_referencia`, el campo "Referencia" de cómo llegar. Con un backend anterior no llega y no se pinta nada.
- `enlace_disponible: false` (ausente equivale a `true`): su invitación web no está publicada o se retiró, y el backend no deja invitar (409 `enlace_no_disponible`). `useLinksUnavailableReason()` da el motivo, o `null` si se puede: con él se deshabilita todo lo que lleva a la invitación (enviarla, a uno o en masa, invitar a mano, pedir datos, avisar de cambios y continuar esos envíos). `LinksUnavailableNotice` lo explica donde estén esos botones: a quien puede publicarla lo lleva a su sección; a los demás les dice que la activa el equipo de XVals. La confirmación y el aviso de cancelación siguen saliendo.
- Copiar o abrir el enlace de un invitado sigue la misma regla (`useGuestLinkBlockedReason()`), con una excepción: sin publicar, quien puede publicarla lo conserva para probar la tarjeta. "Recordar por WhatsApp" se deshabilita como la invitación a mano: su texto no lleva el enlace, pero pregunta por la confirmación, y el invitado no podría confirmar.
- Otra sesión puede retirarla mientras tanto: el 409 se muestra y el evento se vuelve a traer. A mitad de un envío por tandas llega en `detenido.motivo`: queda en pausa con los que faltan pendientes.

## Invitación web

La tarjeta de cada quinceaños en el sitio de invitaciones. La página no la construye ni la enlaza: anota su estado y gestiona su credencial.

- **Estado** (`invitacion_web`: `sin_tarjeta`, `publicada` o `retirada`), con `permisos.gestionar_invitacion_web`. Se cambia a mano, de cualquiera a cualquiera (`useChangeWebInvitation` → `POST /eventos/:id/invitacion-web/`), tras confirmar la consecuencia (`utils/web-invitation.ts`). Con `formato_enlace: 'token'` los enlaces tienen un sitio propio: se puede invitar aunque no tenga tarjeta. Los demás ven el estado en la tarjeta de la lista cuando no se puede invitar.
- **Credencial** (`useEventCredential`, `useIssueCredential`, `useRevokeCredential` → `/eventos/:id/credencial/`), con `permisos.gestionar_credencial`. Rotarla o revocarla deja sin servicio a la tarjeta publicada hasta desplegarla con el par nuevo.
- **El secret solo llega al generar y al rotar.** Vive en `data` de `useIssueCredential` mientras está abierto `IssuedCredentialDialog`; al cerrarlo, `reset()` y `gcTime: 0` lo quitan de la caché de mutaciones. No lo copies a una query, a un store ni a un toast.

## Permisos

Los calcula el backend para el usuario con sesión, en cada evento (`evento.permisos`). Uno que no llega no está concedido.

- `useEventPermissions().can(...)` los traduce a capacidades (`EVENT_CAPABILITIES`: `participants.write` → `gestionar_invitados`, `deliveries.send` → `enviar`…) y responde también las globales del rol. Fuera de la lista de quinceaños es la única forma de consultarlos: no dupliques las reglas del backend.
- La tarjeta de cada evento lee `permisos` directamente: editar y archivar, eliminar, crear anfitrión, asignar responsables, desvincular y solicitar la desvinculación.
- Crear otro evento y el cupo del planner vienen en la cuenta (`eventos`), que se refresca tras crear, archivar, reabrir, eliminar o restaurar.
- `EventScope` espera a que cargue el evento: dentro de una sección los permisos ya se conocen.

## Dependencias

`@/modules/security` (`usePermissions`, `useAccount`, `useUsers`, `CreateUserDialog`). `settings`, `system`, `participants` y los demás módulos del evento importan este: aquí no se importan, para no crear un ciclo entre barrels.

## API pública (`index.ts`)

`EventsPage`, `WebInvitationPage`, `LinksUnavailableNotice`, `useLinksUnavailableReason`, `useGuestLinkBlockedReason`, `isLinksUnavailableError`, `UnlinkRequestNotice`, `needsUnlinkAttention`, `useEventId`, `useActiveEvent`, `useEventHref`, `useEventPermissions` (+ `PanelCapability`), `useEvents`, `useEvent`, `useEventsLastEventStore`, `eventParams`, `eventPath`, `eventSection`, `eventIdFromPath`, `isEventError`, `isEventNotFound`, `EVENT_ERROR_REASONS`, `eventsKeys`, `EVENTS_ROUTES`, `eventSchema` y los tipos `EventId`, `EventPermissions`, `EventStatus`, `EventCredential`, `QuinceEvent`, `UnlinkRequest` y `WebInvitationStatus`.
