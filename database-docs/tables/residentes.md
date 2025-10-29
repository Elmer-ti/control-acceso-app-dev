## Tabla: residentes

### InformaciÃ³n General
- Nombre: `residentes`
- PropÃ³sito: GestiÃ³n de residentes y su informaciÃ³n base; relaciÃ³n con visitas.
- Volumen estimado: Medio
- Frecuencia de uso: Lectura alta; escritura media (altas/bajas/actualizaciones)

### Columnas
- **id**: SERIAL, NOT NULL, PK
- **nombre**: VARCHAR(100), NOT NULL
- **apellido_paterno**: VARCHAR(100), NOT NULL
- **apellido_materno**: VARCHAR(100), NULL
- **tipo_documento**: VARCHAR(20), NOT NULL, DEFAULT 'RUN', CHECK IN ('RUN','PASAPORTE','DNI')
- **documento**: VARCHAR(20), NOT NULL, UNIQUE
- **fecha_nacimiento**: DATE, NULL
- **telefono**: VARCHAR(20), NULL
- **email**: VARCHAR(255), NULL
- **direccion_residencia**: TEXT, NULL
- **numero_residencia**: VARCHAR(20), NULL
- **tipo_residencia**: VARCHAR(50), NULL
- **fecha_ingreso**: DATE, NULL
- **estado**: VARCHAR(20), NOT NULL, DEFAULT 'activo', CHECK IN ('activo','inactivo','suspendido')
- **tipo_residente**: VARCHAR(20), NOT NULL, DEFAULT 'propietario', CHECK IN ('propietario','arrendatario','invitado')
- **vehiculos**: JSONB, NOT NULL, DEFAULT '[]'
- **mascotas**: JSONB, NOT NULL, DEFAULT '[]'
- **ocupantes**: JSONB, NOT NULL, DEFAULT '[]'
- **observaciones**: TEXT, NULL
- **foto_url**: VARCHAR(500), NULL
- **created_by**: INTEGER, NULL, FK `usuarios(id)`
- **updated_by**: INTEGER, NULL, FK `usuarios(id)`
- **created_at**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP
- **updated_at**: TIMESTAMP, NOT NULL, DEFAULT CURRENT_TIMESTAMP

### Relaciones
- 1:N con `visitas` (vÃ­a `visitas.residente_id`, ON DELETE CASCADE)
- N:1 opcional con `usuarios` por trazabilidad (`created_by`, `updated_by`)

### Ãndices
- `idx_residentes_documento (documento)`
- `idx_residentes_estado (estado)`
- `idx_residentes_tipo_residente (tipo_residente)`
- `idx_residentes_created_by (created_by)`

### Queries comunes
```sql
-- BÃºsqueda de residentes
SELECT *
FROM residentes
WHERE (nombre ILIKE $1 OR apellido_paterno ILIKE $1 OR apellido_materno ILIKE $1)
  AND estado = $2
ORDER BY apellido_paterno, nombre
LIMIT 50;
```
