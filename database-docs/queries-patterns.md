## Patrones de Queries

### Tabla: visitas

#### Filtros comunes
- BÃºsqueda por `search` (ILIKE sobre nombre, documento, telÃ©fono)
- Filtro por `estado` ('todos', 'programada', 'activa', 'completada', 'cancelada')
- Filtro por `fecha_visita` (fecha especÃ­fica o hoy)
- Orden: `fecha_visita DESC`, `hora_entrada DESC`

#### Query principal (API)
```sql
SELECT *
FROM visitas
WHERE (nombre_visitante ILIKE '%' || $search || '%' 
   OR documento_visitante ILIKE '%' || $search || '%'
   OR telefono_visitante ILIKE '%' || $search || '%')
  AND ($estado = 'todos' OR estado = $estado)
  AND ($fecha_hoy IS NULL OR fecha_visita = CURRENT_DATE)
ORDER BY fecha_visita DESC, hora_entrada DESC
LIMIT $limit OFFSET $offset;
```

#### Ãndices relevantes
- idx_visitas_fecha_visita
- idx_visitas_estado
- idx_visitas_documento
- idx_visitas_nombre

---

### Tabla: entregas_servicios

#### Filtros comunes
- BÃºsqueda por `search` (ILIKE sobre nombre_completo, documento, empresa)
- Filtro por `estado` ('todos', 'activa', 'completada')
- Filtro por `fecha_hoy` (hoy)
- Orden: `fecha_entrada DESC`

#### Query principal (API)
```sql
SELECT *
FROM entregas_servicios
WHERE (nombre_completo ILIKE '%' || $search || '%' 
   OR documento ILIKE '%' || $search || '%'
   OR empresa ILIKE '%' || $search || '%')
  AND ($estado = 'todos' OR estado = $estado)
  AND ($fecha_hoy IS NULL OR fecha_entrada = CURRENT_DATE)
ORDER BY fecha_entrada DESC
LIMIT $limit OFFSET $offset;
```

#### Ãndices relevantes
- idx_entregas_servicios_estado
- idx_entregas_servicios_fecha_entrada
- idx_entregas_servicios_documento
- idx_entregas_servicios_empresa

---

### Tabla: residentes

#### Filtros comunes
- BÃºsqueda por `search` (ILIKE sobre nombre, apellidos, documento, direcciÃ³n)
- Filtro por `estado` ('activo', 'inactivo', 'suspendido')
- Filtro por `tipo_residente` ('propietario', 'arrendatario', 'invitado')
- Orden configurab le por `sortBy` y `sortOrder`

#### Query principal (API)
```sql
SELECT *
FROM residentes
WHERE (nombre ILIKE '%' || $search || '%' 
   OR apellido_paterno ILIKE '%' || $search || '%'
   OR apellido_materno ILIKE '%' || $search || '%'
   OR documento ILIKE '%' || $search || '%'
   OR direccion_residencia ILIKE '%' || $search || '%')
  AND ($estado IS NULL OR estado = $estado)
  AND ($tipo_residente IS NULL OR tipo_residente = $tipo_residente)
ORDER BY $sortBy $sortOrder
LIMIT $limit OFFSET $offset;
```

#### Ãndices relevantes
- idx_residentes_documento
- idx_residentes_estado
- idx_residentes_tipo_residente

---

### Tabla: logs_acceso

#### PatrÃ³n principal
- Paginado por `timestamp DESC`
- Joins con `usuarios`, `areas`, `dispositivos`

#### Query con joins (API)
```sql
SELECT 
  la.*,
  u.nombre,
  u.apellido,
  a.nombre AS area_nombre,
  d.nombre AS dispositivo_nombre
FROM logs_acceso la
JOIN usuarios u ON la.usuario_id = u.id
JOIN areas a ON la.area_id = a.id
LEFT JOIN dispositivos d ON la.dispositivo_id = d.id
ORDER BY la.timestamp DESC
LIMIT $limit OFFSET $offset;
```

#### Ãndices relevantes
- idx_logs_acceso_timestamp
- idx_logs_acceso_usuario_id
- idx_logs_acceso_area_id

---

### Tabla: permisos_acceso

#### VerificaciÃ³n de acceso con horario
```sql
SELECT EXISTS (
  SELECT 1
  FROM permisos_acceso pa
  WHERE pa.usuario_id = $usuario_id
    AND pa.area_id = $area_id
    AND pa.is_active = true
    AND (pa.fecha_fin IS NULL OR pa.fecha_fin >= CURRENT_DATE)
    AND CURRENT_TIME BETWEEN pa.horario_inicio AND pa.horario_fin
    AND (EXTRACT(DOW FROM CURRENT_DATE)::int + 1) = ANY(pa.dias_semana)
) AS tiene_acceso;
```

---

### Vistas Auxiliares

#### v_usuarios_completos
```sql
SELECT 
  u.id, u.uuid, u.nombre, u.apellido, u.email, u.username, u.estado,
  r.nombre as rol_nombre, r.nivel_acceso, r.color as rol_color,
  p.nombre as perfil_nombre, p.permisos as perfil_permisos
FROM usuarios u
JOIN roles r ON u.rol_id = r.id
JOIN perfiles p ON u.perfil_id = p.id
WHERE u.is_active = true;
```

#### v_accesos_recientes
```sql
SELECT 
  la.id, la.timestamp, la.tipo_acceso, la.resultado,
  u.nombre || ' ' || u.apellido as usuario_nombre,
  a.nombre as area_nombre,
  d.nombre as dispositivo_nombre
FROM logs_acceso la
JOIN usuarios u ON la.usuario_id = u.id
JOIN areas a ON la.area_id = a.id
LEFT JOIN dispositivos d ON la.dispositivo_id = d.id
WHERE la.timestamp >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY la.timestamp DESC;
```

#### vista_sincronizacion_visitas
```sql
SELECT 
  'EstadÃ­sticas de SincronizaciÃ³n' as titulo,
  (SELECT COUNT(*) FROM entradasalida WHERE rut IS NOT NULL) as registros_entradasalida,
  (SELECT COUNT(*) FROM visitas WHERE observaciones LIKE '%entradasalida%') as visitas_sincronizadas,
  (SELECT COUNT(*) FROM visitas) as total_visitas,
  ROUND(porcentaje_calc, 2) as porcentaje_sincronizacion;
```

---

### Joins Frecuentes

1. **visitas** â†” **residentes**
   ```sql
   SELECT v.*, r.nombre, r.apellido_paterno, r.numero_residencia
   FROM visitas v
   JOIN residentes r ON v.residente_id = r.id;
   ```

2. **usuarios** â†” **roles** â†” **perfiles**
   ```sql
   SELECT u.*, r.nombre AS rol, p.nombre AS perfil
   FROM usuarios u
   JOIN roles r ON u.rol_id = r.id
   JOIN perfiles p ON u.perfil_id = p.id;
   ```

3. **logs_acceso** â†” **usuarios** â†” **areas** â†” **dispositivos**
   - Ver query de logs_acceso arriba

4. **permisos_acceso** â†” **usuarios** â†” **areas**
   ```sql
   SELECT pa.*, u.username, a.nombre AS area
   FROM permisos_acceso pa
   JOIN usuarios u ON pa.usuario_id = u.id
   JOIN areas a ON pa.area_id = a.id
   WHERE pa.is_active = true;
   ```
