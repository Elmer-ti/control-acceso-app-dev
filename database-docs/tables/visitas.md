## Tabla: visitas

### InformaciÃ³n General
- Nombre: `visitas`
- PropÃ³sito: Registro de visitas programadas/activas/completadas/canceladas.
- Volumen estimado: Medio/alto
- Frecuencia de uso: Lectura alta; escritura media

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **residente_id**: INTEGER, NOT NULL, FK `residentes(id)` ON DELETE CASCADE
- **nombre_visitante**: VARCHAR(255), NOT NULL
- **apellido_paterno**: VARCHAR(255), NULL
- **apellido_materno**: VARCHAR(255), NULL
- **documento_visitante**: VARCHAR(50), NOT NULL
- **rut**: VARCHAR(20), NULL
- **tipo_documento**: VARCHAR(20), NOT NULL, DEFAULT 'RUN'
- **telefono_visitante**: VARCHAR(20), NULL
- **fecha_visita**: DATE, NOT NULL
- **hora_entrada**: TIME, NULL
- **hora_salida**: TIME, NULL
- **departamento_visita**: VARCHAR(255), NULL
- **ingreso_vehiculo**: BOOLEAN, NOT NULL, DEFAULT FALSE
- **estado**: VARCHAR(20), NOT NULL, DEFAULT 'programada', CHECK IN ('programada','activa','completada','cancelada')
- **observaciones**: TEXT, NULL
- **foto_visitante**: TEXT, NULL
- **vehiculo_placa**: VARCHAR(20), NULL
- **vehiculo_modelo**: VARCHAR(100), NULL
- **vehiculo_color**: VARCHAR(50), NULL
- **created_at**: TIMESTAMPTZ, NOT NULL, DEFAULT NOW()
- **updated_at**: TIMESTAMPTZ, NOT NULL, DEFAULT NOW()

### Relaciones
- `residente_id` â†’ `residentes(id)` (N:1). ON DELETE CASCADE.
- IntegraciÃ³n opcional con `entradasalida` vÃ­a triggers de sincronizaciÃ³n (si la tabla existe).

### Ãndices
- `idx_visitas_residente_id (residente_id)`
- `idx_visitas_fecha_visita (fecha_visita)`
- `idx_visitas_estado (estado)`
- `idx_visitas_documento (documento_visitante)`
- `idx_visitas_nombre (nombre_visitante)`
- `idx_visitas_apellido_paterno (apellido_paterno)`
- `idx_visitas_apellido_materno (apellido_materno)`
- `idx_visitas_departamento (departamento_visita)`
- `idx_visitas_rut (rut)`

### Triggers
- `update_visitas_updated_at` (BEFORE UPDATE) para mantener `updated_at`

### Queries comunes
```sql
-- Listado por fecha y estado (ordenado)
SELECT *
FROM visitas
WHERE fecha_visita = $1
  AND ($2 = 'todos' OR estado = $2)
ORDER BY fecha_visita DESC, hora_entrada DESC
LIMIT $3 OFFSET $4;
```
