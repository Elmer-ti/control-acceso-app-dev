# Mapeo: Secciones de la App → Tablas de Base de Datos

## 📋 Tabla de Contenidos
1. [Visitas](#visitas)
2. [Residentes](#residentes)
3. [Entregas/Servicios](#entregas-servicios)
4. [Entradas/Salidas](#entradas-salidas)
5. [Usuarios](#usuarios)

---

## 🏠 VISITAS

### Tabla en BD: `visitas`

**Ruta en la app:** `/visitas` o `app/(auth)/visitas/page.tsx`

**API:** `/api/visitas`

**Campos principales:**
- `id` - ID único
- `residente_id` - FK a tabla `residentes`
- `nombre_visitante` - Nombre del visitante
- `apellido_paterno` - Apellido paterno
- `apellido_materno` - Apellido materno
- `documento_visitante` - Documento/RUT del visitante
- `tipo_documento` - Tipo de documento (RUN, DNI, etc.)
- `fecha_visita` - Fecha de la visita
- `hora_entrada` - Hora de entrada
- `hora_salida` - Hora de salida
- `estado` - Estado (activa, completada, cancelada)
- `departamento_visita` - Departamento visitado
- `ingreso_vehiculo` - Boolean si ingresó con vehículo
- `vehiculo_placa` - Placa del vehículo
- `vehiculo_modelo` - Modelo del vehículo
- `vehiculo_color` - Color del vehículo
- `observaciones` - Observaciones
- `created_at` - Fecha de creación
- `updated_at` - Fecha de actualización

**Consulta SQL para ver datos:**
```sql
SELECT * FROM visitas ORDER BY created_at DESC;
```

---

## 👥 RESIDENTES

### Tabla en BD: `residentes`

**Ruta en la app:** `/residentes` o `app/(auth)/residentes/page.tsx`

**API:** `/api/residentes`

**Campos principales:**
- `id` - ID único
- `nombre` - Nombre del residente
- `apellido_paterno` - Apellido paterno
- `apellido_materno` - Apellido materno
- `documento` - Documento/RUT (UNIQUE)
- `tipo_documento` - Tipo de documento
- `telefono` - Teléfono
- `email` - Email
- `direccion_residencia` - Dirección
- `numero_residencia` - Número de residencia
- `tipo_residencia` - Tipo de residencia
- `fecha_ingreso` - Fecha de ingreso
- `estado` - Estado (activo, inactivo, suspendido)
- `tipo_residente` - Tipo (propietario, arrendatario, invitado)
- `vehiculos` - JSONB con vehículos
- `mascotas` - JSONB con mascotas
- `ocupantes` - JSONB con ocupantes
- `observaciones` - Observaciones
- `created_at` - Fecha de creación
- `updated_at` - Fecha de actualización

**Consulta SQL para ver datos:**
```sql
SELECT * FROM residentes ORDER BY created_at DESC;
```

---

## 📦 ENTREGAS/SERVICIOS

### Tabla en BD: `entregas_servicios`

**Ruta en la app:** `/entregas-servicios` o `app/(auth)/entregas-servicios/page.tsx`

**API:** `/api/entregas-servicios`

**Campos principales:**
- `id` - ID único
- `nombre_completo` - Nombre completo
- `documento` - Documento/RUT
- `tipo_documento` - Tipo de documento
- `telefono` - Teléfono
- `email` - Email
- `empresa` - Empresa
- `motivo_visita` - Motivo de la visita
- `ubicacion_destino` - Ubicación destino
- `fecha_entrada` - Fecha de entrada
- `hora_entrada` - Hora de entrada
- `fecha_salida` - Fecha de salida
- `hora_salida` - Hora de salida
- `estado` - Estado (activa, completada, cancelada)
- `vehiculo_placa` - Placa del vehículo
- `vehiculo_modelo` - Modelo del vehículo
- `vehiculo_color` - Color del vehículo
- `ingreso_vehiculo` - Boolean si ingresó con vehículo
- `observaciones` - Observaciones
- `created_at` - Fecha de creación
- `updated_at` - Fecha de actualización

**Consulta SQL para ver datos:**
```sql
SELECT * FROM entregas_servicios ORDER BY created_at DESC;
```

---

## 🚪 ENTRADAS/SALIDAS

### Tabla en BD: `entradasalida`

**Ruta en la app:** Usualmente sincronizada automáticamente hacia `visitas`

**API:** No tiene API directa, se sincroniza vía triggers

**Campos principales:**
- `id` - ID único
- `rut` - RUT del visitante
- `fecha` - Fecha y hora del registro
- `i_o` - Entrada o Salida (I/O)
- Otros campos según la estructura

**Consulta SQL para ver datos:**
```sql
SELECT * FROM entradasalida ORDER BY fecha DESC;
```

**Nota:** Esta tabla se sincroniza automáticamente hacia `visitas` mediante triggers.

---

## 👤 USUARIOS

### Tabla en BD: `usuarios`

**Ruta en la app:** `/users` o sección de administración

**API:** `/api/users`

**Campos principales:**
- `id` - ID único
- `username` - Nombre de usuario
- `email` - Email
- `password` - Contraseña (hasheada)
- `estado` - Estado del usuario
- `is_active` - Si está activo
- `created_at` - Fecha de creación
- `updated_at` - Fecha de actualización

**Consulta SQL para ver datos:**
```sql
SELECT id, username, email, estado, is_active, created_at FROM usuarios ORDER BY created_at DESC;
```

---

## 🔍 CÓMO IDENTIFICAR QUÉ TABLA USAR

### Si estás en la sección de:
- **"Libro de Visitas"** → Tabla: `visitas`
- **"Residentes"** → Tabla: `residentes`
- **"Entregas/Servicios"** → Tabla: `entregas_servicios`
- **"Usuarios"** → Tabla: `usuarios`
- **"Entradas/Salidas"** → Tabla: `entradasalida` (pero se sincroniza a `visitas`)

### Para verificar en Supabase:
1. Ve a tu proyecto en Supabase
2. Abre el **SQL Editor**
3. Ejecuta: `SELECT * FROM [nombre_tabla] LIMIT 10;`

### Para ver la estructura de una tabla:
```sql
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'visitas' 
ORDER BY ordinal_position;
```

---

## 📝 NOTAS IMPORTANTES

1. **Sincronización automática:** Los datos de `entradasalida` se sincronizan automáticamente hacia `visitas` mediante triggers de PostgreSQL.

2. **Relaciones:**
   - `visitas.residente_id` → `residentes.id`
   - Las visitas pueden tener un residente asociado

3. **Si hiciste un cambio reciente:**
   - Revisa la tabla correspondiente según la sección donde trabajaste
   - Los cambios se reflejan inmediatamente en la BD
   - Usa `SELECT * FROM [tabla] WHERE updated_at > NOW() - INTERVAL '1 hour';` para ver cambios recientes

---

## 🚀 Consultas Útiles

### Ver cambios recientes en visitas:
```sql
SELECT * FROM visitas 
WHERE updated_at > NOW() - INTERVAL '1 hour'
ORDER BY updated_at DESC;
```

### Ver cambios recientes en residentes:
```sql
SELECT * FROM residentes 
WHERE updated_at > NOW() - INTERVAL '1 hour'
ORDER BY updated_at DESC;
```

### Ver el último registro insertado:
```sql
SELECT * FROM visitas 
ORDER BY id DESC 
LIMIT 1;
```




