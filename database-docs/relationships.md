## Relaciones y Cardinalidades

### Diagrama General
Ver `schema-diagram.mmd` para visualizaciÃ³n completa del ERD.

### MÃ³dulo de Seguridad y Acceso
- `roles` 1:N `usuarios`
  - Un rol puede tener muchos usuarios; cada usuario tiene un rol.
  - ON DELETE RESTRICT (no se puede eliminar un rol si tiene usuarios).
- `perfiles` 1:N `usuarios`
  - Un perfil puede tener muchos usuarios; cada usuario tiene un perfil.
  - ON DELETE RESTRICT (no se puede eliminar un perfil si tiene usuarios).
- `usuarios` 1:N `sesiones`
  - Un usuario puede tener mÃºltiples sesiones; cada sesiÃ³n pertenece a un usuario.
  - ON DELETE CASCADE (al eliminar usuario se eliminan sus sesiones).
- `usuarios` 1:N `auditoria`
  - Un usuario puede generar mÃºltiples registros de auditorÃ­a.
  - ON DELETE SET NULL (al eliminar usuario, los registros de auditorÃ­a se mantienen pero sin referencia).

### RelaciÃ³n N:M - Permisos de Acceso
- `usuarios` N:M `areas` (vÃ­a `permisos_acceso`)
  - `permisos_acceso` es tabla puente con atributos propios (horario, dÃ­as, vigencia, tipo).
  - `permisos_acceso.usuario_id` â†’ `usuarios(id)` ON DELETE CASCADE
  - `permisos_acceso.area_id` â†’ `areas(id)` ON DELETE CASCADE
  - UNIQUE(usuario_id, area_id) evita duplicados.

### MÃ³dulo Operacional
- `areas` 1:N `dispositivos`
  - Un Ã¡rea puede tener muchos dispositivos; cada dispositivo pertenece a un Ã¡rea.
  - ON DELETE SET NULL (al eliminar Ã¡rea, los dispositivos quedan sin Ã¡rea asignada).
- `usuarios` 1:N `logs_acceso`
  - Un usuario puede generar muchos logs de acceso.
  - ON DELETE CASCADE (al eliminar usuario se eliminan sus logs).
- `areas` 1:N `logs_acceso`
  - Un Ã¡rea puede tener muchos logs de acceso.
  - ON DELETE CASCADE (al eliminar Ã¡rea se eliminan sus logs).
- `dispositivos` 1:N `logs_acceso`
  - Un dispositivo puede generar muchos logs de acceso.
  - ON DELETE SET NULL (al eliminar dispositivo, los logs se mantienen sin referencia al dispositivo).

### MÃ³dulo de Comunidad
- `residentes` 1:N `visitas`
  - Un residente puede recibir muchas visitas; cada visita se asocia a un residente.
  - ON DELETE CASCADE (al eliminar residente se eliminan sus visitas).
- `usuarios` 1:N `residentes` (trazabilidad)
  - RelaciÃ³n opcional por `created_by` y `updated_by` para auditorÃ­a.
  - No hay FK constraint estricto en el schema actual.

### Relaciones Recursivas
- `usuarios` 1:N `usuarios`
  - `created_by` y `updated_by` permiten trazabilidad de quiÃ©n creÃ³/actualizÃ³ un usuario.
  - ON DELETE permite NULL (si se elimina el creador, el registro se mantiene).

### IntegraciÃ³n Externa (Condicional)
- `entradasalida` â†’ `visitas`
  - No es FK directa; la sincronizaciÃ³n se realiza vÃ­a triggers condicionales.
  - Si existe la tabla `entradasalida`, los triggers `sync_entradasalida_to_visitas_*` mantienen `visitas` actualizada.

### Resumen de Cardinalidades
| RelaciÃ³n | Tipo | ON DELETE |
|----------|------|-----------|
| roles â†’ usuarios | 1:N | RESTRICT |
| perfiles â†’ usuarios | 1:N | RESTRICT |
| usuarios â†’ sesiones | 1:N | CASCADE |
| usuarios â†’ auditoria | 1:N | SET NULL |
| usuarios â†” areas (permisos_acceso) | N:M | CASCADE |
| areas â†’ dispositivos | 1:N | SET NULL |
| usuarios â†’ logs_acceso | 1:N | CASCADE |
| areas â†’ logs_acceso | 1:N | CASCADE |
| dispositivos â†’ logs_acceso | 1:N | SET NULL |
| residentes â†’ visitas | 1:N | CASCADE |

### Relaciones Potencialmente Faltantes (Opcionales)
- `visitas.created_by` â†’ `usuarios(id)` para trazabilidad.
- `entregas_servicios.created_by` â†’ `usuarios(id)` para trazabilidad.
- Contrato formal con tabla externa `entradasalida` (usada por triggers de sincronizaciÃ³n hacia `visitas`).
