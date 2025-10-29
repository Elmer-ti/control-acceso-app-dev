# Auditoría de Eliminación de Usuarios

## 🔍 Sistema de Debugging Implementado

He añadido logs detallados en todo el flujo de eliminación para identificar exactamente dónde está fallando:

### 📍 Puntos de Logging

1. **🔵 FRONTEND** (`app/(auth)/usuarios/page.tsx`)
   - Usuario a eliminar
   - Token presente
   - URL y método HTTP
   - Headers enviados
   - Response status y data

2. **🟡 MIDDLEWARE** (`app/middleware.ts`)
   - Ruta protegida detectada
   - Token en cookies (presente/ausente)
   - Token en header Authorization (presente/ausente)
   - Token decodificado (userId, rol_id, perfil_id)
   - Headers agregados al request

3. **🔴 ENDPOINT API** (`app/api/users/[id]/route.ts`)
   - ID del usuario a eliminar
   - Headers recibidos (Authorization, x-user-id, x-user-rol)
   - Usuario encontrado en BD
   - Resultado del UPDATE
   - Registro de auditoría

## 🧪 Instrucciones de Prueba

### Paso 1: Abrir la Consola del Navegador
1. Abre Chrome DevTools (F12)
2. Ve a la pestaña "Console"
3. Limpia la consola (Ctrl+L)

### Paso 2: Abrir la Terminal del Servidor
1. Mantén visible la terminal donde corre `npm run dev`
2. Los logs del servidor aparecerán aquí

### Paso 3: Realizar la Prueba
1. Ve a la sección de Usuarios en la aplicación
2. Crea un nuevo usuario de prueba (ej: "TestUser")
3. Haz clic en eliminar ese usuario
4. Confirma la eliminación

### Paso 4: Analizar los Logs

Deberías ver esta secuencia de logs:

#### En la Consola del Navegador (Frontend):
```
🔵 ========================================
🔵 FRONTEND - Iniciando eliminación de usuario
🔵 Usuario a eliminar: [ID] - [username]
🔵 Token presente: true
🔵 ========================================
🔵 URL: /api/users/[ID]
🔵 Method: DELETE
🔵 Headers: { Authorization: "Bearer ...", Content-Type: "application/json" }
🔵 Response status: 200
🔵 Response ok: true
🔵 Response data: { success: true, message: "..." }
🔵 ✅ Eliminación exitosa en el servidor
🔵 ========================================
```

#### En la Terminal del Servidor (Middleware):
```
🟡 MIDDLEWARE - Ruta protegida detectada: /api/users/[ID]
🟡 Token en cookies: AUSENTE
🟡 Header Authorization: PRESENTE
🟡 Token extraído del header Authorization
🟡 MIDDLEWARE - Token válido decodificado:
   - userId: [ID]
   - rol_id: [ID]
   - perfil_id: [ID]
🟡 MIDDLEWARE - Headers agregados exitosamente
```

#### En la Terminal del Servidor (Endpoint):
```
🔴 ========================================
🔴 DELETE /api/users/[id] - INICIANDO
🔴 ========================================
🔴 Usuario a eliminar - ID: [ID]
🔴 Headers recibidos:
   - Authorization: PRESENTE
   - x-user-id: [ID]
   - x-user-rol: [ID]
🔴 Buscando usuario en la BD...
🔴 Usuario encontrado: [username]
🔴 updated_by: [ID]
🔴 Ejecutando UPDATE para soft delete...
🔴 Resultado del UPDATE:
   - Data: [...]
   - Error: null
🔴 Usuario eliminado exitosamente en BD
🔴 Registrando auditoría...
🔴 Auditoría registrada exitosamente
🔴 ========================================
🔴 DELETE COMPLETADO EXITOSAMENTE
🔴 ========================================
```

## 🚨 Posibles Problemas y Diagnósticos

### Problema 1: No aparecen logs del MIDDLEWARE
**Diagnóstico**: El middleware no se está ejecutando
**Solución**: Verificar que el servidor se haya reiniciado correctamente

### Problema 2: `x-user-id` es AUSENTE en el endpoint
**Diagnóstico**: El middleware no está agregando los headers
**Causas posibles**:
- Token inválido o expirado
- Token no se está enviando correctamente desde el frontend
- Middleware no está extrayendo el token del header Authorization

### Problema 3: Response status 401
**Diagnóstico**: No autorizado
**Causas posibles**:
- Token no está presente o es inválido
- El middleware no está pasando el request al endpoint

### Problema 4: UPDATE retorna error
**Diagnóstico**: Error en la base de datos
**Verificar**:
- Credenciales de Supabase correctas
- Tabla `usuarios` existe y tiene los campos correctos
- Usuario existe en la BD

### Problema 5: Response success pero usuario sigue en BD
**Diagnóstico**: El UPDATE no está funcionando correctamente
**Verificar directamente en la BD**:
```sql
SELECT id, username, is_active, estado 
FROM usuarios 
WHERE username = 'TestUser';
```

## 📊 Verificación en Base de Datos

Después de eliminar un usuario, verifica directamente en Supabase:

```sql
-- Ver el usuario eliminado
SELECT id, username, email, is_active, estado, updated_at, updated_by
FROM usuarios
WHERE username = 'TestUser';

-- Debe mostrar:
-- is_active: false
-- estado: 'inactivo'
-- updated_at: fecha reciente
-- updated_by: ID del usuario que eliminó

-- Ver registro de auditoría
SELECT *
FROM auditoria
WHERE tabla_afectada = 'usuarios'
  AND accion LIKE '%eliminó usuario%'
ORDER BY created_at DESC
LIMIT 5;
```

## 🔧 Próximos Pasos

1. **Ejecuta la prueba** siguiendo las instrucciones arriba
2. **Captura los logs** completos de la consola y terminal
3. **Envíame los logs** para analizar exactamente dónde está fallando
4. **Verifica la BD** directamente con las queries SQL proporcionadas

## 📝 Información Adicional Necesaria

Para diagnosticar completamente el problema, necesito saber:

1. ¿Aparecen los logs 🔵 del FRONTEND?
2. ¿Aparecen los logs 🟡 del MIDDLEWARE?
3. ¿Aparecen los logs 🔴 del ENDPOINT?
4. ¿Qué valores específicos aparecen en cada log?
5. ¿Hay algún error en los logs?
6. ¿Qué muestra la query SQL directa en la BD?

---

**Fecha**: Octubre 29, 2025
**Estado**: Sistema de debugging implementado - Esperando pruebas

