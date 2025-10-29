## Recomendaciones de OptimizaciÃ³n y Mejoras

### Ãndices Adicionales Sugeridos

#### 1. Ãndices Compuestos para Queries Frecuentes

**visitas**: Ãndice compuesto para listados operacionales
```sql
CREATE INDEX idx_visitas_fecha_estado ON visitas(fecha_visita DESC, estado);
```
**RazÃ³n**: Acelera queries que filtran por fecha y estado simultÃ¡neamente.
**Impacto estimado**: Mejora 30-50% en queries de listado diario.

**logs_acceso**: Ãndices compuestos para reportes
```sql
CREATE INDEX idx_logs_usuario_timestamp ON logs_acceso(usuario_id, timestamp DESC);
CREATE INDEX idx_logs_area_timestamp ON logs_acceso(area_id, timestamp DESC);
```
**RazÃ³n**: Mejora reportes por usuario y por Ã¡rea.
**Impacto estimado**: ReducciÃ³n de 40-60% en tiempo de reporting.

**entregas_servicios**: Ãndice compuesto operacional
```sql
CREATE INDEX idx_entregas_fecha_estado ON entregas_servicios(fecha_entrada DESC, estado);
```
**RazÃ³n**: Queries de listado diario son muy comunes.

---

### EstandarizaciÃ³n de Tipos Temporales

#### Problema Detectado
- Tablas core usan `TIMESTAMP`
- `visitas` y `entregas_servicios` usan `TIMESTAMPTZ`

#### RecomendaciÃ³n
```sql
-- Estandarizar TODOS los campos *_at a TIMESTAMPTZ
ALTER TABLE usuarios ALTER COLUMN created_at TYPE TIMESTAMPTZ;
ALTER TABLE usuarios ALTER COLUMN updated_at TYPE TIMESTAMPTZ;
-- Repetir para todas las tablas core
```
**RazÃ³n**: Consistencia y mejor manejo de zonas horarias en Supabase.
**Impacto**: Mejora claridad y evita bugs de timezone.

---

### Trazabilidad en Tablas de Dominio

#### visitas y entregas_servicios
```sql
-- Agregar trazabilidad
ALTER TABLE visitas 
ADD COLUMN created_by INTEGER REFERENCES usuarios(id),
ADD COLUMN updated_by INTEGER REFERENCES usuarios(id);

ALTER TABLE entregas_servicios 
ADD COLUMN created_by INTEGER REFERENCES usuarios(id),
ADD COLUMN updated_by INTEGER REFERENCES usuarios(id);
```
**RazÃ³n**: AuditorÃ­a completa de quiÃ©n creÃ³/modificÃ³ cada registro.
**Beneficio**: Cumplimiento de auditorÃ­a y trazabilidad operacional.

---

### IntegraciÃ³n con entradasalida

#### Documentar Contrato Formal
Crear `docs/CONTRATO-ENTRADASALIDA.md` con:
- Estructura esperada de la tabla (id, rut, fecha, i_o)
- Valores vÃ¡lidos para i_o ('I', 'O', 'ENTRADA', 'SALIDA')
- Formato de fecha esperado
- Comportamiento de triggers

#### ValidaciÃ³n en Triggers
```sql
-- Agregar validaciones en sync_entradasalida_to_visitas_insert
IF NEW.i_o NOT IN ('I', 'O', 'ENTRADA', 'SALIDA') THEN
  RAISE WARNING 'Valor i_o invÃ¡lido: %', NEW.i_o;
  RETURN NEW;
END IF;
```

---

### Performance de RLS

#### Monitoreo Recomendado
```sql
-- Query para identificar tablas con peor performance RLS
SELECT schemaname, tablename, 
       pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public' AND rowsecurity = true
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

#### Ãndices para PolÃ­ticas RLS
```sql
-- Si las polÃ­ticas filtran por uuid frecuentemente
CREATE INDEX idx_usuarios_uuid_activo ON usuarios(uuid) WHERE is_active = true AND estado = 'activo';
```

---

### Constraints Adicionales

#### visitas: Evitar MÃºltiples Activas
```sql
-- Constraint parcial Ãºnico (solo para activas)
CREATE UNIQUE INDEX idx_visitas_documento_activa 
ON visitas(documento_visitante) 
WHERE estado = 'activa';
```
**RazÃ³n**: Prevenir que un mismo visitante tenga mÃºltiples visitas activas simultÃ¡neas.
**Nota**: El trigger ya lo previene a nivel lÃ³gico, pero esto aÃ±ade capa DB.

---

### Particionamiento (Para Tablas de Alto Volumen)

#### logs_acceso - Particionamiento por Fecha
Si el volumen de logs supera 10M+ registros:
```sql
-- Convertir a tabla particionada por mes
CREATE TABLE logs_acceso_2024_10 PARTITION OF logs_acceso
FOR VALUES FROM ('2024-10-01') TO ('2024-11-01');
-- Crear particiones futuras automÃ¡ticamente
```
**RazÃ³n**: Mejora queries con filtros por fecha; facilita archivado.

---

### Limpieza y Mantenimiento

#### PolÃ­ticas de RetenciÃ³n
```sql
-- FunciÃ³n para archivar logs antiguos
CREATE OR REPLACE FUNCTION archivar_logs_antiguos(meses_antiguedad INTEGER DEFAULT 12)
RETURNS INTEGER AS 
DECLARE
  rows_archived INTEGER;
BEGIN
  WITH archived AS (
    DELETE FROM logs_acceso
    WHERE timestamp < NOW() - (meses_antiguedad || ' months')::INTERVAL
    RETURNING *
  )
  SELECT COUNT(*) INTO rows_archived FROM archived;
  
  RETURN rows_archived;
END;
 LANGUAGE plpgsql;
```

#### Sesiones Expiradas
```sql
-- Limpiar sesiones expiradas periÃ³dicamente
DELETE FROM sesiones
WHERE expires_at < NOW() - INTERVAL '7 days';
```

---

### Prioridades de ImplementaciÃ³n

1. **Alta Prioridad**
   - âœ… Ãndices compuestos (visitas, logs_acceso, entregas_servicios)
   - âœ… EstandarizaciÃ³n TIMESTAMPTZ

2. **Media Prioridad**
   - Agregar created_by/updated_by a visitas y entregas_servicios
   - Documentar contrato entradasalida
   - Constraint UNIQUE parcial en visitas

3. **Baja Prioridad (segÃºn crecimiento)**
   - Particionamiento de logs_acceso
   - PolÃ­ticas de retenciÃ³n automatizadas
   - Ãndices RLS especÃ­ficos

---

### Checklist de ImplementaciÃ³n

- [ ] Crear Ã­ndices compuestos sugeridos
- [ ] Estandarizar tipos temporales a TIMESTAMPTZ
- [ ] Agregar trazabilidad a tablas de dominio
- [ ] Documentar contrato entradasalida
- [ ] Establecer polÃ­tica de retenciÃ³n de logs
- [ ] Monitorear performance de RLS
- [ ] Evaluar particionamiento segÃºn volumen

**Fecha recomendada de revisiÃ³n**: Trimestral o al alcanzar 100K registros en logs_acceso.
