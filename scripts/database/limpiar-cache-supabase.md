# Cómo Limpiar el Caché de Supabase

## 1. Caché del Navegador (Table Editor)

### Opción A: Hard Refresh
- **Windows/Linux**: `Ctrl + Shift + R` o `Ctrl + F5`
- **Mac**: `Cmd + Shift + R`

### Opción B: Limpiar Caché del Navegador
1. Abre las herramientas de desarrollador (`F12`)
2. Click derecho en el botón de recargar
3. Selecciona "Vaciar caché y volver a cargar de forma forzada"

### Opción C: Modo Incógnito/Privado
- Abre una ventana de incógnito y accede a Supabase
- Esto evita usar el caché existente

## 2. Caché de Supabase Table Editor

### Opción A: Refrescar la Tabla
1. En Supabase Table Editor, haz click en el botón de **refresh** (icono de recargar)
2. O cierra y vuelve a abrir la tabla

### Opción B: Cambiar el Filtro
1. Aplica un filtro temporal (ej: `id > 0`)
2. Luego quita el filtro
3. Esto fuerza una nueva consulta

### Opción C: Cambiar el Orden
1. Cambia el orden de las columnas
2. Vuelve al orden original
3. Esto refresca la vista

## 3. Caché de la Base de Datos (PostgreSQL)

### Verificar y Limpiar Estadísticas
```sql
-- Actualizar estadísticas de las tablas (no es caché, pero ayuda)
ANALYZE visitas;
ANALYZE entradasalida;

-- Verificar si hay vistas materializadas (caché real)
SELECT schemaname, matviewname 
FROM pg_matviews 
WHERE schemaname = 'public';

-- Si hay vistas materializadas, refrescarlas:
-- REFRESH MATERIALIZED VIEW nombre_vista;
```

### Limpiar Planes de Consulta en Caché
```sql
-- Limpiar planes de consulta en caché (PostgreSQL)
DISCARD PLANS;
```

## 4. Caché de la Aplicación (Next.js)

Si tu app usa Next.js y tiene caché:

### Opción A: Limpiar Caché de Next.js
```bash
# Eliminar carpeta .next (caché de build)
rm -rf .next

# En Windows PowerShell:
Remove-Item -Recurse -Force .next
```

### Opción B: Limpiar Caché de Node Modules
```bash
# Limpiar node_modules y reinstalar
rm -rf node_modules
npm install

# O usar:
npm cache clean --force
```

## 5. Caché de Supabase Realtime

Si estás usando Supabase Realtime y hay problemas:

### Opción A: Desconectar y Reconectar
```javascript
// En tu código
const channel = supabase.channel('visitas')
  .on('postgres_changes', { ... }, callback)
  .subscribe();

// Para limpiar:
channel.unsubscribe();
// Luego vuelve a suscribirte
```

### Opción B: Limpiar Subscripciones
```javascript
// Desconectar todas las subscripciones
supabase.removeAllChannels();
```

## 6. Verificar Datos en Tiempo Real (SQL Directo)

Para asegurarte de ver los datos más recientes, usa SQL directo:

```sql
-- Ver los últimos registros sin caché
SELECT * FROM visitas 
ORDER BY created_at DESC 
LIMIT 10;

-- Forzar una consulta nueva
SELECT * FROM visitas 
WHERE id > 0
ORDER BY created_at DESC 
LIMIT 10;
```

## 7. Solución Rápida Recomendada

**Para Table Editor de Supabase:**
1. Cierra todas las pestañas de Supabase
2. Limpia el caché del navegador (`Ctrl + Shift + Delete`)
3. Abre Supabase en modo incógnito
4. O simplemente usa SQL Editor en lugar de Table Editor para ver datos en tiempo real

**Para la Aplicación:**
1. Limpia el caché del navegador
2. O abre la app en modo incógnito
3. Verifica que no haya Service Workers activos

## Nota Importante

Supabase Table Editor puede tener un pequeño delay en mostrar datos nuevos. Si necesitas ver datos en tiempo real, usa:
- **SQL Editor** (siempre muestra datos actuales)
- **API directamente** (sin intermediarios)
- **Realtime subscriptions** (actualizaciones en tiempo real)




