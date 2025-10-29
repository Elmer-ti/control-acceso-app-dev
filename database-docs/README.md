# DocumentaciÃ³n de Base de Datos â€“ ControlAcceso V2

## ðŸ“‹ Ãndice

### Documentos Principales
- [schema-complete.sql](schema-complete.sql) - DDL completo ejecutable
- [schema-diagram.mmd](schema-diagram.mmd) - ERD Mermaid visualizable
- [relationships.md](relationships.md) - AnÃ¡lisis de relaciones y cardinalidades
- [migrations-history.md](migrations-history.md) - Historial de migraciones
- [queries-patterns.md](queries-patterns.md) - Patrones de queries comunes
- [recommendations.md](recommendations.md) - Mejoras e Ã­ndices sugeridos

### DocumentaciÃ³n por Tabla

#### Seguridad y Acceso
- [tables/roles.md](tables/roles.md)
- [tables/perfiles.md](tables/perfiles.md)
- [tables/usuarios.md](tables/usuarios.md)
- [tables/areas.md](tables/areas.md)
- [tables/dispositivos.md](tables/dispositivos.md)
- [tables/permisos_acceso.md](tables/permisos_acceso.md)
- [tables/logs_acceso.md](tables/logs_acceso.md)
- [tables/sesiones.md](tables/sesiones.md)
- [tables/auditoria.md](tables/auditoria.md)
- [tables/configuracion_sistema.md](tables/configuracion_sistema.md)

#### Dominio Operacional
- [tables/residentes.md](tables/residentes.md)
- [tables/visitas.md](tables/visitas.md)
- [tables/entregas_servicios.md](tables/entregas_servicios.md)

---

## ðŸŽ¯ Resumen Ejecutivo

### Arquitectura del Sistema
El sistema de Control de Acceso V2 utiliza PostgreSQL/Supabase con un diseÃ±o modular que separa:
1. **Seguridad y AutenticaciÃ³n**: Roles, perfiles, usuarios, sesiones
2. **Control de Acceso**: Ãreas, dispositivos, permisos, logs
3. **AuditorÃ­a**: Registro automÃ¡tico de cambios
4. **Comunidad**: Residentes, visitas, entregas/servicios

### EstadÃ­sticas del Schema

| MÃ©trica | Cantidad |
|---------|----------|
| **Tablas** | 13 |
| **Vistas** | 4 |
| **Ãndices** | 30+ |
| **Triggers** | 10+ |
| **Funciones** | 8+ |
| **RLS Policies** | 40+ |

### CaracterÃ­sticas Destacadas
- âœ… **Row Level Security (RLS)** completo en todas las tablas
- âœ… **AuditorÃ­a automÃ¡tica** via triggers
- âœ… **SincronizaciÃ³n en tiempo real** con tabla externa `entradasalida`
- âœ… **Soft deletes** con campos `is_active`
- âœ… **Trazabilidad** con `created_by`/`updated_by`
- âœ… **Timestamps automÃ¡ticos** con triggers `updated_at`

---

## ðŸš€ CÃ³mo Usar Esta DocumentaciÃ³n

### Para Desarrolladores
1. Consulta [schema-diagram.mmd](schema-diagram.mmd) para visiÃ³n general del ERD
2. Lee [tables/nombre-tabla.md](tables/) para detalles de columnas y relaciones
3. Revisa [queries-patterns.md](queries-patterns.md) para ejemplos de queries

### Para DBAs
1. Ejecuta [schema-complete.sql](schema-complete.sql) para recrear el schema
2. Consulta [migrations-history.md](migrations-history.md) para trazabilidad de cambios
3. Implementa mejoras de [recommendations.md](recommendations.md)

### Para Product Managers
1. Revisa [relationships.md](relationships.md) para entender flujos de datos
2. Consulta la secciÃ³n de estadÃ­sticas para dimensionar volÃºmenes

---

## ðŸ“Š Estructura de Tablas

### MÃ³dulo de Seguridad
```
roles (catÃ¡logo) â†’ usuarios
perfiles (catÃ¡logo) â†’ usuarios
usuarios â†” areas (via permisos_acceso)
usuarios â†’ sesiones
usuarios â†’ auditoria
```

### MÃ³dulo Operacional
```
areas â†’ dispositivos
usuarios/areas/dispositivos â†’ logs_acceso
```

### MÃ³dulo de Comunidad
```
residentes â†’ visitas
entregas_servicios (standalone)
```

### IntegraciÃ³n Externa
```
entradasalida (externa) --trigger--> visitas
```

---

## ðŸ” Row Level Security (RLS)

### Estado
RLS estÃ¡ **habilitado** en todas las tablas con polÃ­ticas especÃ­ficas por operaciÃ³n (SELECT/INSERT/UPDATE/DELETE).

### Funciones Helper
- `is_admin()` - Verifica si el usuario actual es admin
- `is_admin_or_supervisor()` - Verifica admin o supervisor
- `is_authenticated()` - Verifica si estÃ¡ autenticado

### Importante
- El `service_role_key` de Supabase **bypasea RLS** (solo en servidor)
- La `anon_key` **respeta RLS** (cliente)
- Todas las polÃ­ticas se basan en `auth.uid()`

Ver [scripts/database/01-habilitar-rls-completo.sql](../scripts/database/01-habilitar-rls-completo.sql)

---

## ðŸ”„ Migraciones

### Estado Actual
âœ… Todas las migraciones consolidadas en `schema-complete.sql`

### Historial
Ver [migrations-history.md](migrations-history.md) para detalles completos.

**Ãšltima migraciÃ³n**: RLS completo (01-habilitar-rls-completo.sql)

---

## ðŸ“ˆ Rendimiento e Ãndices

### Ãndices CrÃ­ticos
- `idx_logs_acceso_timestamp` - Para ordenamiento de logs
- `idx_visitas_fecha_visita` - Para listados diarios
- `idx_usuarios_email`, `idx_usuarios_username` - Para autenticaciÃ³n

### Optimizaciones Pendientes
Ver [recommendations.md](recommendations.md) para:
- Ãndices compuestos sugeridos
- EstandarizaciÃ³n de tipos temporales
- PolÃ­ticas de retenciÃ³n

---

## ðŸ› ï¸ Mantenimiento

### Scripts Ãštiles

#### Verificar RLS
```bash
psql -f scripts/database/02-verificar-rls.sql
```

#### Sincronizar Visitas
```sql
SELECT sincronizar_todas_las_visitas();
```

#### Monitorear SincronizaciÃ³n
```sql
SELECT * FROM vista_sincronizacion_visitas;
```

### Backups Recomendados
- **Diario**: Backup completo de la base de datos
- **Semanal**: Backup de logs_acceso y auditoria
- **Mensual**: VerificaciÃ³n de integridad de relaciones

---

## ðŸ“ Notas TÃ©cnicas

### Convenciones
- Nombres de tablas: snake_case, plural
- Columnas: snake_case
- Ãndices: `idx_tabla_columna`
- FKs: `fk_tabla_referencia`
- Triggers: `trigger_accion_tabla` o `tr_accion`

### Tipos de Datos
- Timestamps: `TIMESTAMPTZ` (recomendado) o `TIMESTAMP`
- IDs: `SERIAL` (PRIMARY KEY)
- UUIDs: `UUID` (para integraciÃ³n con Supabase Auth)
- Arrays: `type[]` (e.g., `INTEGER[]`)
- JSON: `JSONB` (indexable)

### Valores por Defecto
- `is_active`: `true`
- `created_at`: `CURRENT_TIMESTAMP` o `NOW()`
- `estado`: VarÃ­a por tabla (generalmente `'activo'`)

---

## ðŸ”— Referencias Externas

### Supabase
- [DocumentaciÃ³n RLS](https://supabase.com/docs/guides/auth/row-level-security)
- [Triggers en PostgreSQL](https://supabase.com/docs/guides/database/postgres/triggers)

### PostgreSQL
- [Ãndices](https://www.postgresql.org/docs/current/indexes.html)
- [Particionamiento](https://www.postgresql.org/docs/current/ddl-partitioning.html)

---

## ðŸ“ž Soporte

Para preguntas o mejoras sobre el schema:
1. Revisar [recommendations.md](recommendations.md)
2. Consultar [queries-patterns.md](queries-patterns.md)
3. Verificar [migrations-history.md](migrations-history.md)

---

**Ãšltima actualizaciÃ³n**: Octubre 2025  
**VersiÃ³n del Schema**: 2.0 (consolidado)  
**Estado**: ProducciÃ³n
