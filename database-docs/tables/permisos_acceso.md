## Tabla: permisos_acceso

### InformaciÃ³n General
- Nombre: `permisos_acceso`
- PropÃ³sito: Relaciona `usuarios` con `areas` (N:M) y define permisos con ventana horaria y vigencia.
- Volumen estimado: Medio (escala con usuarios x Ã¡reas)
- Frecuencia de uso: Lectura alta; escritura media (gestiÃ³n de permisos)

### Columnas
- **id**: SERIAL, NOT NULL, PK
  - DescripciÃ³n: Identificador del permiso.
  - Ejemplo: 1024
- **usuario_id**: INTEGER, NOT NULL, FK `usuarios(id)` ON DELETE CASCADE
  - DescripciÃ³n: Usuario al que se le otorga acceso.
  - Ãndices: `idx_permisos_acceso_usuario_id`
  - Ejemplo: 12
- **area_id**: INTEGER, NOT NULL, FK `areas(id)` ON DELETE CASCADE
  - DescripciÃ³n: Ãrea a la que se otorga acceso.
  - Ãndices: `idx_permisos_acceso_area_id`
  - Ejemplo: 3
- **tipo_permiso**: VARCHAR(20), NOT NULL, DEFAULT 'lectura', CHECK IN ('lectura','escritura','admin')
  - DescripciÃ³n: Nivel de permiso.
  - Ejemplos: 'lectura', 'escritura', 'admin'
- **horario_inicio**: TIME, NOT NULL, DEFAULT '00:00:00'
  - DescripciÃ³n: Inicio de ventana horaria.
  - Ejemplo: '08:00:00'
- **horario_fin**: TIME, NOT NULL, DEFAULT '23:59:59'
  - DescripciÃ³n: Fin de ventana horaria.
  - Ejemplo: '18:00:00'
- **dias_semana**: INTEGER[], NOT NULL, DEFAULT '{1,2,3,4,5,6,7}'
  - DescripciÃ³n: DÃ­as vÃ¡lidos (1=Lunes ... 7=Domingo).
  - Ejemplo: '{1,2,3,4,5}'
- **fecha_inicio**: DATE, NOT NULL, DEFAULT CURRENT_DATE
  - DescripciÃ³n: Inicio de vigencia del permiso.
- **fecha_fin**: DATE, NULL
  - DescripciÃ³n: Fin de vigencia (opcional).
- **granted_by**: INTEGER, NULL, FK `usuarios(id)`
  - DescripciÃ³n: Usuario que otorgÃ³ el permiso.
- **granted_at**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP
  - DescripciÃ³n: Fecha/hora de otorgamiento.
- **is_active**: BOOLEAN, NOT NULL, DEFAULT true
  - DescripciÃ³n: Estado lÃ³gico del permiso.
- UNIQUE(usuario_id, area_id)
  - RazÃ³n: Evitar duplicados del mismo permiso base.

### Validaciones/Constraints
- CHECK `tipo_permiso` en ('lectura','escritura','admin').
- UNIQUE `(usuario_id, area_id)`.

### Relaciones
- `usuario_id` â†’ `usuarios(id)` (N:1). ON DELETE CASCADE.
- `area_id` â†’ `areas(id)` (N:1). ON DELETE CASCADE.
- Tipo: Junction table (N:M) con atributos propios.

### Ãndices
- `idx_permisos_acceso_usuario_id (usuario_id)`: filtro por usuario.
- `idx_permisos_acceso_area_id (area_id)`: filtro por Ã¡rea.

### Queries comunes
```sql
-- Permisos vigentes de un usuario para un Ã¡rea
SELECT *
FROM permisos_acceso
WHERE usuario_id = $1
  AND area_id = $2
  AND is_active = true
  AND (fecha_fin IS NULL OR fecha_fin >= CURRENT_DATE);
```
