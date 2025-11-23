# 🔧 Solución: Visitas Duplicadas y Formato de Hora

## 📋 Problema Identificado

El sistema estaba creando registros duplicados de visitas:
- **Síntoma**: Al marcar una salida, se creaba un nuevo registro en lugar de actualizar el existente
- **Causa raíz**: El trigger de sincronización tenía una lógica incorrecta que insertaba registros tanto para ENTRADA como para SALIDA
- **Problema adicional**: El formato de hora no mostraba segundos

## ✅ Solución Implementada

### 1. Corrección del Trigger de Sincronización

**Archivo**: `fix-trigger-sincronizacion-visitas.sql`

**Cambios principales**:
- ✅ Solo crea un registro cuando hay ENTRADA (`I` o `ENTRADA`)
- ✅ Actualiza el mismo registro cuando hay SALIDA (`O` o `SALIDA`)
- ✅ Guarda horas con formato `HH:MM:SS` (incluyendo segundos)
- ✅ Verifica que no exista una visita activa antes de crear una nueva
- ✅ Si hay una salida sin entrada previa, crea un registro completado (caso edge)

### 2. Limpieza de Datos Duplicados

**Archivo**: `limpiar-visitas-duplicadas.sql`

**Funcionalidad**:
- 🔍 Identifica registros duplicados por RUT y fecha
- 🎯 Conserva el mejor registro (prioriza registros completos con entrada y salida)
- 🗑️ Elimina duplicados de forma inteligente
- 📊 Genera auditoría de registros eliminados
- ✅ Consolida datos de registros duplicados en el registro a conservar

### 3. Actualización de Visualización

**Archivos modificados**:
- `app/components/visitas/VisitasTable.tsx`
- `app/services/sync-automatico.service.ts`

**Mejoras**:
- ✅ Muestra horas con segundos (`HH:MM:SS`)
- ✅ Maneja diferentes formatos de hora correctamente
- ✅ Asegura consistencia en toda la aplicación

## 🚀 Pasos de Implementación

### Paso 1: Ejecutar Limpieza de Duplicados

**IMPORTANTE**: Ejecutar PRIMERO para limpiar datos existentes.

```bash
# Conectarse a la base de datos de Supabase
# Opción A: Desde Supabase Dashboard > SQL Editor
# Opción B: Desde terminal con psql

# Copiar y ejecutar el contenido de:
scripts/database/limpiar-visitas-duplicadas.sql
```

**Resultado esperado**:
```
✅ LIMPIEZA COMPLETADA
Registros eliminados: X
Total de visitas ahora: Y
Duplicados restantes: 0
🎉 ¡Ya no hay duplicados! La tabla está limpia.
```

### Paso 2: Aplicar Nuevo Trigger

**IMPORTANTE**: Ejecutar DESPUÉS de la limpieza.

```bash
# En el mismo SQL Editor de Supabase, ejecutar:
scripts/database/fix-trigger-sincronizacion-visitas.sql
```

**Resultado esperado**:
```
✅ TRIGGERS CORREGIDOS EXITOSAMENTE

📋 Cambios aplicados:
  1. Entrada (I/ENTRADA): Crea nueva visita SOLO si no existe una activa
  2. Salida (O/SALIDA): Actualiza visita existente con hora de salida
  3. Horas se guardan con SEGUNDOS (HH:MM:SS)
  4. Ya NO se crearán registros duplicados
```

### Paso 3: Reiniciar la Aplicación

```bash
# Desde el directorio del proyecto
npm run dev
```

### Paso 4: Verificar Funcionamiento

1. **Verificar tabla limpia**:
   - Ir a módulo de Visitas
   - Verificar que no haya registros duplicados
   - Confirmar que las horas muestran segundos

2. **Probar nueva entrada**:
   - Registrar una nueva entrada en el sistema de control de acceso
   - Verificar que se cree UN solo registro con estado "activa"
   - Verificar que la hora incluya segundos

3. **Probar salida**:
   - Registrar la salida del mismo visitante
   - Verificar que se ACTUALICE el mismo registro (no se cree uno nuevo)
   - Verificar que el estado cambie a "completada"
   - Verificar que ahora tenga hora de entrada Y hora de salida

## 🔍 Verificación de Integridad

### Consulta SQL para verificar duplicados:

```sql
-- Verificar que NO haya duplicados
SELECT 
    documento_visitante as "RUT",
    fecha_visita as "Fecha",
    COUNT(*) as "Cantidad de registros",
    STRING_AGG(id::TEXT, ', ' ORDER BY id) as "IDs"
FROM visitas
GROUP BY documento_visitante, fecha_visita
HAVING COUNT(*) > 1
ORDER BY fecha_visita DESC;

-- Si esta consulta NO devuelve filas, ¡todo está correcto! ✅
```

### Consulta SQL para verificar formato de horas:

```sql
-- Verificar que las horas tengan segundos
SELECT 
    id,
    documento_visitante,
    fecha_visita,
    hora_entrada,
    hora_salida,
    estado,
    CASE 
        WHEN hora_entrada::TEXT ~ '^\d{2}:\d{2}:\d{2}' THEN '✅'
        ELSE '❌'
    END as "Entrada OK",
    CASE 
        WHEN hora_salida::TEXT ~ '^\d{2}:\d{2}:\d{2}' THEN '✅'
        ELSE '❌'
    END as "Salida OK"
FROM visitas
WHERE hora_entrada IS NOT NULL OR hora_salida IS NOT NULL
ORDER BY created_at DESC
LIMIT 20;
```

### Consulta para ver triggers activos:

```sql
-- Verificar que los triggers estén activos
SELECT 
    tgname as "Nombre del Trigger",
    tgtype as "Tipo",
    tgenabled as "Habilitado",
    pg_get_triggerdef(oid) as "Definición"
FROM pg_trigger 
WHERE tgname LIKE '%sync_entradasalida%'
ORDER BY tgname;
```

## 📊 Monitoreo Continuo

### Vista de sincronización (opcional):

Puedes crear una vista para monitorear el estado:

```sql
CREATE OR REPLACE VIEW vista_estado_visitas AS
SELECT 
    fecha_visita,
    COUNT(*) as total_visitas,
    SUM(CASE WHEN estado = 'activa' THEN 1 ELSE 0 END) as activas,
    SUM(CASE WHEN estado = 'completada' THEN 1 ELSE 0 END) as completadas,
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as con_entrada_y_salida,
    SUM(CASE WHEN hora_entrada IS NOT NULL AND hora_salida IS NULL THEN 1 ELSE 0 END) as solo_entrada,
    SUM(CASE WHEN hora_entrada IS NULL AND hora_salida IS NOT NULL THEN 1 ELSE 0 END) as solo_salida
FROM visitas
GROUP BY fecha_visita
ORDER BY fecha_visita DESC;

-- Consultar la vista
SELECT * FROM vista_estado_visitas;
```

## ⚠️ Troubleshooting

### Problema: Todavía veo duplicados después de ejecutar la limpieza

**Solución**:
1. Ejecutar nuevamente `limpiar-visitas-duplicadas.sql`
2. Verificar que no haya procesos de sincronización en ejecución
3. Verificar los logs para identificar qué está creando los duplicados

### Problema: Las horas no se muestran con segundos

**Solución**:
1. Verificar que el nuevo código del componente esté desplegado
2. Limpiar caché del navegador (Ctrl + Shift + R)
3. Verificar en la base de datos que las horas tengan el formato correcto

### Problema: El trigger no se está ejecutando

**Solución**:
1. Verificar que los triggers estén habilitados:
   ```sql
   SELECT tgname, tgenabled FROM pg_trigger WHERE tgname LIKE '%sync_entradasalida%';
   ```
2. Verificar que la función exista:
   ```sql
   SELECT proname FROM pg_proc WHERE proname LIKE '%sync_entradasalida%';
   ```
3. Revisar logs de PostgreSQL para errores

## 📝 Notas Técnicas

### Cambios en la Lógica del Trigger

**ANTES** (incorrecto):
```sql
-- Intentaba insertar SIEMPRE (tanto para entrada como salida)
INSERT INTO visitas (...) VALUES (...)
WHERE NOT EXISTS (...);  -- ❌ Este WHERE no funciona en INSERT VALUES
```

**AHORA** (correcto):
```sql
-- Para ENTRADA: Verificar primero si existe
SELECT id INTO visita_activa_id FROM visitas WHERE ...;
IF visita_activa_id IS NULL THEN
    INSERT INTO visitas (...) VALUES (...);  -- ✅ Solo insertar si no existe
END IF;

-- Para SALIDA: Solo actualizar
IF visita_activa_id IS NOT NULL THEN
    UPDATE visitas SET hora_salida = ... WHERE id = visita_activa_id;  -- ✅ Solo actualizar
END IF;
```

### Formato de Hora

- **Tipo de datos en BD**: `TIME` (PostgreSQL)
- **Formato almacenado**: `HH:MM:SS` (ej: `14:30:45`)
- **Formato mostrado**: `HH:MM:SS` (ej: `14:30:45`)
- **Precisión**: Segundos (sin milisegundos para simplicidad)

## ✅ Checklist de Implementación

- [ ] Ejecutar `limpiar-visitas-duplicadas.sql`
- [ ] Verificar que no haya duplicados en la base de datos
- [ ] Ejecutar `fix-trigger-sincronizacion-visitas.sql`
- [ ] Verificar que los triggers estén activos
- [ ] Reiniciar la aplicación
- [ ] Probar registro de entrada (crear nuevo registro)
- [ ] Probar registro de salida (actualizar registro existente)
- [ ] Verificar que las horas muestren segundos
- [ ] Verificar que no se creen duplicados
- [ ] Monitorear por 24 horas

## 📞 Soporte

Si encuentras algún problema después de aplicar esta solución:
1. Revisar los logs de la aplicación
2. Revisar los logs de PostgreSQL
3. Ejecutar las consultas de verificación mencionadas arriba
4. Documentar el problema con capturas de pantalla y logs

---

**Fecha de creación**: 2025-11-19  
**Versión**: 1.0  
**Sistema**: Control de Acceso V2






