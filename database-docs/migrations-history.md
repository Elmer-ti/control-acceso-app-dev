## Historial de Migraciones

### Orden CronolÃ³gico Recomendado

#### 1. database-migration.sql
**DescripciÃ³n**: MigraciÃ³n base completa del sistema.
**Contenido**:
- Core: roles, perfiles, usuarios, areas, dispositivos, permisos_acceso, logs_acceso, sesiones, auditoria, configuracion_sistema, residentes
- Ãndices para todas las tablas base
- Vistas Ãºtiles (v_usuarios_completos, v_accesos_recientes, v_permisos_usuario)
- Funciones utilitarias (get_user_permissions, check_user_access, get_users_by_role_stats)
- Triggers updated_at y auditorÃ­a
**Estado**: Aplicado y consolidado en schema-complete.sql

#### 2. crear-tabla-visitas.sql
**DescripciÃ³n**: CreaciÃ³n inicial de tabla visitas.
**Contenido**:
- Tabla visitas con campos base
- Ãndices (residente_id, fecha_visita, estado, documento, nombre)
- Trigger updated_at
- Comentarios de documentaciÃ³n
**Estado**: Aplicado

#### 3. actualizar-tabla-visitas.sql
**DescripciÃ³n**: Ajuste de tipo_documento por defecto.
**Contenido**:
- ALTER tipo_documento DEFAULT 'RUN'
- Agregar columnas faltantes si no existen
**Estado**: Aplicado

#### 4. migrar-tabla-visitas.sql
**DescripciÃ³n**: MigraciÃ³n extendida de visitas.
**Contenido**:
- Agregar apellido_paterno, apellido_materno, departamento_visita, ingreso_vehiculo
- Ãndices adicionales para bÃºsqueda
- Datos de prueba y estadÃ­sticas
**Estado**: Aplicado

#### 5. agregar-campo-rut-visitas.sql
**DescripciÃ³n**: Agregar campo rut y sincronizaciÃ³n con entradasalida.
**Contenido**:
- Columna rut, Ã­ndice
- MigraciÃ³n de documento_visitante a rut
- Funciones y triggers de sincronizaciÃ³n con entradasalida
**Estado**: Aplicado

#### 6. agregar-foreign-key-visitas.sql
**DescripciÃ³n**: Agregar FK entre visitas y residentes.
**Contenido**:
- ALTER TABLE ADD CONSTRAINT fk_visitas_residente
- Verificaciones de relaciÃ³n
**Estado**: Aplicado

#### 7. crear-tabla-entregas-servicios.sql
**DescripciÃ³n**: CreaciÃ³n inicial de tabla entregas_servicios.
**Contenido**:
- Tabla completa con todos los campos
- Ãndices
- Trigger updated_at
- Datos de ejemplo
**Estado**: Aplicado

#### 8. migrar-tabla-entregas-servicios.sql
**DescripciÃ³n**: MigraciÃ³n desde visitas_externas a entregas_servicios.
**Contenido**:
- CREATE TABLE IF NOT EXISTS
- INSERT desde visitas_externas (si existe)
- Ãndices y trigger
**Estado**: Aplicado

#### 9. eliminar-estado-cancelada-entregas.sql
**DescripciÃ³n**: Ajuste final de constraint CHECK en entregas_servicios.
**Contenido**:
- UPDATE registros canceladas â†’ completada
- DROP CONSTRAINT estado_check
- ADD CONSTRAINT estado IN ('activa','completada')
**Estado**: Aplicado

#### 10. sincronizacion-tiempo-real-definitiva.sql
**DescripciÃ³n**: SincronizaciÃ³n robusta entradasalida â†’ visitas.
**Contenido**:
- Funciones sync_entradasalida_to_visitas_insert/update
- Triggers tr_sync_entradasalida_insert/update
- Vista vista_sincronizacion_visitas
- FunciÃ³n sincronizar_todas_las_visitas
**Estado**: Aplicado (condicional en schema-complete.sql)

#### 11. 01-habilitar-rls-completo.sql
**DescripciÃ³n**: ImplementaciÃ³n completa de Row Level Security.
**Contenido**:
- Funciones helper (is_admin, is_admin_or_supervisor, is_authenticated)
- Habilitar RLS en todas las tablas
- PolÃ­ticas SELECT/INSERT/UPDATE/DELETE por tabla
**Estado**: Aplicado

#### 12. Scripts de VerificaciÃ³n
**DescripciÃ³n**: Scripts diagnÃ³sticos y de validaciÃ³n.
**Archivos**:
- 02-verificar-rls.sql
- verificar-tabla-visitas.sql
- verificar-tabla-entregas-servicios.sql
- verificar-sincronizacion-visitas.sql
- QUERY-VERIFICACION-BD.sql
**Estado**: Scripts auxiliares para testing

### Scripts Alternos/Anteriores (No consolidados)
- sincronizacion-automatica-sql.sql (versiÃ³n anterior de sincronizaciÃ³n)
- trigger-sincronizacion-completo.sql (versiÃ³n anterior de sincronizaciÃ³n)
- Varios scripts de sincronizaciÃ³n manual y debug

### Estado Actual del Schema
El archivo `schema-complete.sql` refleja el estado consolidado de todas las migraciones aplicadas, incluyendo:
- âœ… Todas las tablas con sus Ãºltimas modificaciones
- âœ… Ãndices optimizados
- âœ… Triggers de updated_at y auditorÃ­a
- âœ… RLS completo con polÃ­ticas
- âœ… Vistas y funciones auxiliares
- âœ… SincronizaciÃ³n condicional con entradasalida

### Migraciones Pendientes
Ninguna. El schema estÃ¡ completamente actualizado.
