# 📝 Guía de Uso del Logger

## ✅ Logger Ya Implementado

Tu aplicación ahora tiene un logger profesional que:
- ✅ NO expone información sensible en producción
- ✅ Formatea logs correctamente
- ✅ Redacta automáticamente passwords, tokens, etc.
- ✅ Permite diferentes niveles (info, error, warn, debug)

---

## 🚀 Cómo Usar el Logger

### Importar el Logger

```typescript
import logger, { loggers } from '@/app/lib/logger';
```

### Uso Básico

```typescript
// Información general
logger.info('Usuario creado exitosamente');

// Errores
logger.error('Error al crear usuario', { userId: 123 });

// Advertencias
logger.warn('Intento de acceso no autorizado');

// Debug (solo en desarrollo)
logger.debug('Valor de variable:', { data: someData });
```

### Uso Contextual (Recomendado)

```typescript
// Logs de autenticación
loggers.auth('Login attempt', { username: 'admin' });
loggers.auth('Login successful', { userId: 123, role: 'admin' });

// Logs de API
loggers.api('API request', { method: 'POST', path: '/api/users' });

// Logs de base de datos
loggers.db('Query executed', { table: 'usuarios', duration: 45 });

// Logs de seguridad (siempre se registran)
loggers.security('Suspicious activity detected', { ip: '1.2.3.4' });
```

### Logs con Datos Sensibles (Se Redactan Automáticamente)

```typescript
// ✅ SEGURO: password será redactado automáticamente
logger.info('User data', {
  username: 'admin',
  password: '123456', // ← Será eliminado del log
  token: 'abc123',    // ← Será eliminado del log
});

// Output en producción:
// { username: 'admin' }
// password y token NO aparecen
```

---

## 📊 Niveles de Log

| Nivel | Cuándo Usar | Producción | Desarrollo |
|-------|-------------|------------|------------|
| `debug` | Info de desarrollo | ❌ NO se muestra | ✅ Se muestra |
| `info` | Eventos importantes | ✅ Se muestra | ✅ Se muestra |
| `warn` | Advertencias | ✅ Se muestra | ✅ Se muestra |
| `error` | Errores | ✅ Se muestra | ✅ Se muestra |

### Configurar Nivel

```env
# .env.local
LOG_LEVEL=debug  # Muestra todo (desarrollo)
LOG_LEVEL=info   # Muestra info, warn, error (producción)
LOG_LEVEL=warn   # Solo warn y error
LOG_LEVEL=error  # Solo errores
```

---

## 🔄 Migrar de console.log a logger

### Paso 1: Importar

```typescript
// Al inicio del archivo
import logger, { loggers } from '@/app/lib/logger';
```

### Paso 2: Reemplazar

```typescript
// ❌ ANTES
console.log('Usuario encontrado:', userId);
console.error('Error en login:', error);
console.warn('Token expirado');

// ✅ DESPUÉS
logger.info('Usuario encontrado', { userId });
logger.error('Error en login', { error });
logger.warn('Token expirado');
```

### Paso 3: Mejorar con Contexto

```typescript
// ✅ AÚN MEJOR
loggers.auth('Usuario encontrado', { userId });
loggers.auth('Error en login', { error });
loggers.security('Token expirado', { userId });
```

---

## 📝 Ejemplos por Caso de Uso

### Login Endpoint

```typescript
export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();
    
    // Log de intento
    loggers.auth('Login attempt', { username });
    
    // Buscar usuario
    const user = await findUser(username);
    
    if (!user) {
      loggers.security('Login failed - User not found', { username });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }
    
    // Verificar password
    const valid = await verifyPassword(password, user.passwordHash);
    
    if (!valid) {
      loggers.security('Login failed - Invalid password', { username });
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
    }
    
    // Éxito
    loggers.auth('Login successful', { 
      username, 
      userId: user.id, 
      role: user.role 
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error('Login error', { error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
```

### CRUD Endpoint

```typescript
export async function POST(request: NextRequest) {
  const start = Date.now();
  
  try {
    const data = await request.json();
    
    loggers.api('Creating user', { username: data.username });
    
    const user = await createUser(data);
    
    const duration = Date.now() - start;
    loggers.perf('User created', duration, { userId: user.id });
    
    return NextResponse.json({ success: true, user });
  } catch (error) {
    const duration = Date.now() - start;
    logger.error('Failed to create user', { 
      error, 
      duration, 
      data: { username: data?.username } 
    });
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 });
  }
}
```

### Database Operations

```typescript
async function getUserById(id: number) {
  const start = Date.now();
  
  try {
    loggers.db('Fetching user', { userId: id });
    
    const user = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', id)
      .single();
    
    const duration = Date.now() - start;
    logger.debug('User fetched', { userId: id, duration });
    
    return user;
  } catch (error) {
    const duration = Date.now() - start;
    logger.error('Failed to fetch user', { userId: id, error, duration });
    throw error;
  }
}
```

---

## 🛡️ Campos que se Redactan Automáticamente

El logger automáticamente elimina estos campos de los logs:

```typescript
// Estos campos NUNCA aparecerán en logs:
- password
- password_hash
- token
- access_token
- refresh_token
- authorization
- cookie
- jwt
- *.password (cualquier campo que termine en password)
- *.token (cualquier campo que termine en token)
```

### Ejemplo:

```typescript
logger.info('User data', {
  id: 123,
  username: 'admin',
  password: 'secret123',      // ← Redactado
  token: 'abc',               // ← Redactado
  profile: {
    email: 'admin@example.com',
    access_token: 'xyz'       // ← Redactado
  }
});

// Output:
// {
//   id: 123,
//   username: 'admin',
//   profile: {
//     email: 'admin@example.com'
//   }
// }
```

---

## 🧪 Testing

### En Desarrollo

Los logs se ven así:

```
[14:32:15] INFO (auth): Login attempt
    username: "admin"
[14:32:15] INFO (auth): Login successful
    username: "admin"
    userId: 1
    role: "admin"
```

### En Producción

Los logs son JSON (para procesamiento por herramientas):

```json
{"level":"info","time":1635789135000,"module":"auth","username":"admin","msg":"Login attempt"}
{"level":"info","time":1635789136000,"module":"auth","username":"admin","userId":1,"role":"admin","msg":"Login successful"}
```

---

## 📊 Herramientas para Ver Logs en Producción

### Vercel Logs

```bash
# Instalar Vercel CLI
npm i -g vercel

# Ver logs en tiempo real
vercel logs --follow

# Ver logs con filtro
vercel logs --filter "error"
```

### En Vercel Dashboard

1. Ir a tu proyecto en Vercel
2. Click en "Logs" (menú superior)
3. Ver logs en tiempo real

---

## 🎯 Checklist de Migración

### Archivos Críticos (Ya Migrados)

- [x] `app/api/auth/login/route.ts` ✅

### Archivos Pendientes

Ver archivos con console.log:

```bash
grep -r "console\." app/api --include="*.ts" -l
```

### Proceso de Migración

Para cada archivo:

1. [ ] Importar logger
2. [ ] Reemplazar console.log → logger.info (o nivel apropiado)
3. [ ] Agregar contexto útil
4. [ ] Probar que funciona
5. [ ] Commit

---

## ⚠️ Errores Comunes

### Error 1: "logger is not defined"

**Causa:** Olvidaste importar

**Solución:**
```typescript
import logger, { loggers } from '@/app/lib/logger';
```

### Error 2: Logs no aparecen en desarrollo

**Causa:** Nivel de log muy alto

**Solución:**
```env
# .env.local
LOG_LEVEL=debug
```

### Error 3: Información sensible aparece en logs

**Causa:** Campo no está en la lista de redacción

**Solución:**
Agregar campo en `app/lib/logger.ts`:

```typescript
redact: {
  paths: [
    'password',
    // ... otros
    'mi_campo_sensible', // ← Agregar aquí
  ],
}
```

---

## 🚀 Próximos Pasos

1. ✅ Logger implementado
2. ✅ Login migrado
3. ⏸️ Migrar otros endpoints (cuando tengas tiempo)
4. ⏸️ Configurar herramienta de logs en producción (opcional)

---

**El archivo más crítico (login) ya está migrado.** ✅

Los demás archivos puedes migrarlos gradualmente cuando tengas tiempo.

---

**Última actualización:** 29 de Octubre, 2025  
**Estado:** Logger listo para usar

