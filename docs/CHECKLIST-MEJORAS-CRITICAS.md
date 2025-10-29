# ✅ Checklist de Mejoras Críticas - ControlAcceso V2

**Objetivo:** Preparar el proyecto para producción a gran escala  
**Tiempo Estimado:** 4-6 semanas  
**Última Actualización:** 29 de Octubre, 2025

---

## 🔴 Fase 1: Seguridad Crítica (Semana 1-2)

### ✅ 1.1 Implementar Row Level Security (RLS) en Supabase - COMPLETADO

**📦 IMPLEMENTACIÓN COMPLETADA**
- ✅ Script ejecutado: `scripts/database/01-habilitar-rls-completo.sql`
- ✅ Verificación exitosa: `scripts/database/02-verificar-rls.sql`
- ✅ 13 tablas protegidas con RLS
- ✅ 40+ políticas de seguridad activas
- ✅ Funciones helper implementadas

**📊 Resultado:**
- ✅ RLS habilitado en todas las tablas críticas
- ✅ Seguridad a nivel de base de datos
- ✅ Protección contra accesos no autorizados

**📅 Completado:** 29 de Octubre, 2025

#### □ Tabla: usuarios
```sql
-- Habilitar RLS
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios pueden ver solo su perfil
CREATE POLICY "usuarios_select_own" ON usuarios
  FOR SELECT
  USING (auth.uid()::text = uuid::text);

-- Policy: Solo admins pueden crear usuarios
CREATE POLICY "usuarios_insert_admin" ON usuarios
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE uuid::text = auth.uid()::text 
      AND rol_id = 1
    )
  );

-- Policy: Solo admins pueden actualizar usuarios
CREATE POLICY "usuarios_update_admin" ON usuarios
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE uuid::text = auth.uid()::text 
      AND rol_id = 1
    )
  );

-- Policy: Solo admins pueden eliminar usuarios
CREATE POLICY "usuarios_delete_admin" ON usuarios
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE uuid::text = auth.uid()::text 
      AND rol_id = 1
    )
  );
```

#### □ Tabla: visitas
```sql
ALTER TABLE visitas ENABLE ROW LEVEL SECURITY;

-- Policy: Usuarios autenticados pueden ver visitas
CREATE POLICY "visitas_select_authenticated" ON visitas
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Policy: Usuarios autenticados pueden crear visitas
CREATE POLICY "visitas_insert_authenticated" ON visitas
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
```

#### □ Tabla: residentes
```sql
ALTER TABLE residentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "residentes_select_authenticated" ON residentes
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "residentes_insert_admin" ON residentes
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE uuid::text = auth.uid()::text 
      AND rol_id IN (1, 2)
    )
  );
```

#### □ Tabla: entregas_servicios
```sql
ALTER TABLE entregas_servicios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "entregas_select_authenticated" ON entregas_servicios
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "entregas_insert_authenticated" ON entregas_servicios
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');
```

#### □ Tabla: auditoria (Solo lectura para admins)
```sql
ALTER TABLE auditoria ENABLE ROW LEVEL SECURITY;

CREATE POLICY "auditoria_select_admin" ON auditoria
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM usuarios 
      WHERE uuid::text = auth.uid()::text 
      AND rol_id = 1
    )
  );
```

#### □ Verificar todas las policies
```sql
-- Query para verificar RLS habilitado
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND rowsecurity = true;

-- Query para ver todas las policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public';
```

---

### 1.2 Implementar Rate Limiting

**📦 CÓDIGO LISTO - SOLO FALTA CONFIGURAR UPSTASH**

#### ✅ Código Implementado
- ✅ Dependencias instaladas: `@upstash/ratelimit`, `@upstash/redis`
- ✅ Utilidad creada: `app/lib/ratelimit.ts`
- ✅ Middleware actualizado: `app/middleware.ts`
- ✅ Login protegido: `app/api/auth/login/route.ts`
- ✅ Variables agregadas a: `env.example`

#### 🔧 Siguiente Paso: Configurar Upstash (10 minutos)

**Guía completa:** `docs/implementations/CONFIGURAR-UPSTASH-RATE-LIMITING.md`

**Quick Start:**
1. Crear cuenta en https://console.upstash.com/
2. Crear base de datos Redis (plan free)
3. Copiar credenciales
4. Agregar a `.env.local`:
```env
UPSTASH_REDIS_REST_URL=https://tu-redis-url.upstash.io
UPSTASH_REDIS_REST_TOKEN=tu_token_aqui
RATE_LIMIT_ENABLED=true
```
5. Reiniciar servidor
6. Probar con múltiples intentos de login

**⏱️ Tiempo:** 10 minutos para configurar Upstash

#### □ Crear utilidad de rate limiting
```typescript
// app/lib/ratelimit.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

// Rate limiter para login (5 intentos por 10 segundos)
export const loginRateLimiter = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "10 s"),
  analytics: true,
  prefix: "ratelimit:login",
});

// Rate limiter general para API (100 requests por minuto)
export const apiRateLimiter = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, "1 m"),
  analytics: true,
  prefix: "ratelimit:api",
});

// Rate limiter para crear recursos (30 por minuto)
export const createRateLimiter = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(30, "1 m"),
  analytics: true,
  prefix: "ratelimit:create",
});
```

#### □ Aplicar rate limiting en login
```typescript
// app/api/auth/login/route.ts
import { loginRateLimiter } from '@/app/lib/ratelimit';

export async function POST(request: NextRequest) {
  // Obtener IP
  const ip = request.headers.get('x-forwarded-for') || 
             request.headers.get('x-real-ip') || 
             'unknown';
  
  // Verificar rate limit
  const { success, limit, reset, remaining } = await loginRateLimiter.limit(ip);
  
  if (!success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Demasiados intentos de login. Intenta de nuevo más tarde.',
        retryAfter: Math.floor((reset - Date.now()) / 1000),
      },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': remaining.toString(),
          'X-RateLimit-Reset': reset.toString(),
        }
      }
    );
  }
  
  // Continuar con el login...
}
```

#### □ Aplicar rate limiting en middleware
```typescript
// app/middleware.ts
import { apiRateLimiter } from '@/app/lib/ratelimit';

export async function middleware(request: NextRequest) {
  // Solo para rutas API
  if (request.nextUrl.pathname.startsWith('/api')) {
    const ip = request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';
    
    const { success, limit, reset, remaining } = await apiRateLimiter.limit(ip);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': limit.toString(),
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': reset.toString(),
            'Retry-After': Math.floor((reset - Date.now()) / 1000).toString(),
          }
        }
      );
    }
  }
  
  // Continuar con el middleware existente...
}
```

---

### ✅ 1.3 Restringir CORS y Remote Patterns - COMPLETADO

**📦 IMPLEMENTACIÓN COMPLETADA**
- ✅ `vercel.json` - CORS restringido a dominio de Vercel
- ✅ `next.config.ts` - Imágenes solo de Supabase
- ✅ Documentación: `docs/implementations/CONFIGURAR-CORS-PRODUCCION.md`

**📅 Completado:** 29 de Octubre, 2025

#### □ Actualizar vercel.json
```json
{
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Origin",
          "value": "https://tu-dominio-produccion.com"
        },
        {
          "key": "Access-Control-Allow-Credentials",
          "value": "true"
        }
      ]
    }
  ]
}
```

#### □ Actualizar next.config.ts
```typescript
images: {
  remotePatterns: [
    {
      protocol: 'https',
      hostname: 'tu-bucket.supabase.co', // Específico
      port: '',
      pathname: '/storage/v1/object/public/**',
    },
  ],
}
```

---

### ✅ 1.4 Eliminar JWT_SECRET Fallback - COMPLETADO

**📦 IMPLEMENTACIÓN COMPLETADA**
- ✅ `app/lib/auth.ts` - JWT_SECRET ahora es obligatorio
- ✅ Error claro si falta la variable
- ✅ No más fallbacks inseguros

**📅 Completado:** 29 de Octubre, 2025

#### □ Actualizar app/lib/auth.ts
```typescript
// Antes (❌)
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key';

// Después (✅)
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is required');
}
```

---

### ✅ 1.5 Logger Profesional - COMPLETADO

**📦 IMPLEMENTACIÓN COMPLETADA**
- ✅ Dependencias instaladas: `pino`, `pino-pretty`
- ✅ Utilidad creada: `app/lib/logger.ts`
- ✅ Login migrado: `app/api/auth/login/route.ts`
- ✅ Redacción automática de datos sensibles
- ✅ Documentación: `docs/implementations/GUIA-LOGGER.md`
- ✅ Script helper: `scripts/replace-console-logs.sh`

**📊 Estado:**
- ✅ Archivo más crítico (login) migrado
- ⏸️ 125 console.log restantes (no críticos, migrar gradualmente)

**📅 Completado:** 29 de Octubre, 2025

#### □ Crear utilidad de logger
```typescript
// app/lib/logger.ts
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: process.env.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: { colorize: true }
  } : undefined,
});

export default logger;
```

#### □ Reemplazar console.log
```bash
# Buscar todos los console.log
grep -r "console.log" app/

# Reemplazar con logger
# console.log('mensaje') → logger.info('mensaje')
# console.error('error') → logger.error('error')
```

---

## 🟡 Fase 2: Testing Básico (Semana 3-4)

### 2.1 Configurar Testing Framework

#### □ Instalar dependencias
```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom \
  @testing-library/user-event jest-environment-jsdom @types/jest
```

#### □ Crear jest.config.js
```javascript
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  collectCoverageFrom: [
    'app/**/*.{js,jsx,ts,tsx}',
    '!app/**/*.d.ts',
    '!app/**/layout.tsx',
    '!app/**/page.tsx',
  ],
  coverageThreshold: {
    global: {
      statements: 30,
      branches: 30,
      functions: 30,
      lines: 30,
    },
  },
}

module.exports = createJestConfig(customJestConfig)
```

#### □ Crear jest.setup.js
```javascript
import '@testing-library/jest-dom'
```

#### □ Agregar scripts en package.json
```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

---

### 2.2 Tests de Autenticación (Críticos)

#### □ Test: Login exitoso
```typescript
// __tests__/api/auth/login.test.ts
import { POST } from '@/app/api/auth/login/route';

describe('POST /api/auth/login', () => {
  it('debería autenticar usuario válido', async () => {
    const request = new Request('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'admin',
        password: 'Admin123!'
      })
    });
    
    const response = await POST(request as any);
    const data = await response.json();
    
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.token).toBeDefined();
    expect(data.user).toBeDefined();
  });
});
```

#### □ Test: Login con credenciales inválidas
```typescript
it('debería rechazar credenciales inválidas', async () => {
  const request = new Request('http://localhost/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      username: 'admin',
      password: 'wrong-password'
    })
  });
  
  const response = await POST(request as any);
  const data = await response.json();
  
  expect(response.status).toBe(401);
  expect(data.success).toBe(false);
});
```

#### □ Test: Validación de inputs
```typescript
it('debería validar campos requeridos', async () => {
  const request = new Request('http://localhost/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'admin' }) // falta password
  });
  
  const response = await POST(request as any);
  const data = await response.json();
  
  expect(response.status).toBe(400);
  expect(data.success).toBe(false);
});
```

---

### 2.3 Tests de Servicios

#### □ Test: Dashboard Service
```typescript
// __tests__/services/dashboard.service.test.ts
import { dashboardService } from '@/app/services/dashboard.service';

describe('DashboardService', () => {
  it('debería cachear estadísticas', async () => {
    const token = 'test-token';
    
    // Primera llamada
    const result1 = await dashboardService.getStats(token);
    
    // Segunda llamada (debería usar caché)
    const result2 = await dashboardService.getStats(token);
    
    expect(result1).toEqual(result2);
  });
  
  it('debería invalidar caché', () => {
    dashboardService.invalidateCache('stats');
    // Verificar que el caché se limpió
  });
});
```

---

### 2.4 Tests de Hooks

#### □ Test: useAuth Hook
```typescript
// __tests__/hooks/useAuth.test.tsx
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/app/context/AuthContext';

describe('useAuth', () => {
  it('debería iniciar sin usuario', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });
    
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
  
  it('debería hacer login correctamente', async () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider
    });
    
    await act(async () => {
      await result.current.login('admin', 'Admin123!');
    });
    
    expect(result.current.user).not.toBeNull();
    expect(result.current.isAuthenticated).toBe(true);
  });
});
```

---

### 2.5 Ejecutar Tests

#### □ Ejecutar suite de tests
```bash
npm run test
```

#### □ Verificar cobertura
```bash
npm run test:coverage
```

#### □ Objetivo: Alcanzar 30%+ de cobertura

---

## 🟢 Fase 3: TypeScript Strict (Semana 3-4)

### 3.1 Generar Tipos de Supabase

#### □ Instalar CLI de Supabase
```bash
npm install -g supabase
```

#### □ Login en Supabase
```bash
supabase login
```

#### □ Generar tipos
```bash
npx supabase gen types typescript \
  --project-id "dokosvvtuzfggidilycs" \
  --schema public > app/types/supabase.ts
```

#### □ Actualizar imports
```typescript
// Antes (❌)
import type { Database } from '@/app/types/database';

// Después (✅)
import type { Database } from '@/app/types/supabase';
```

---

### 3.2 Activar TypeScript Strict (Gradual)

#### □ Crear tsconfig.strict.json
```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "strict": true,
    "strictNullChecks": true,
    "noImplicitAny": true
  }
}
```

#### □ Migrar archivo por archivo
```typescript
// Al inicio del archivo
// @ts-check
// @ts-strict

// O agregar en tsconfig
"include": [
  "app/lib/auth.ts",  // ✅ Migrado
  "app/lib/api-client.ts",  // ✅ Migrado
  // Agregar más a medida que se migran
]
```

#### □ Eliminar `as any`
```bash
# Buscar todos los as any
grep -r "as any" app/

# Reemplazar con tipos correctos
```

---

## 📊 Verificación Final

### Checklist de Producción

#### Seguridad
- [ ] RLS habilitado en todas las tablas
- [ ] Rate limiting implementado
- [ ] CORS restringido a dominio específico
- [ ] Remote patterns restringidos
- [ ] JWT_SECRET sin fallback
- [ ] Console.logs eliminados de producción

#### Testing
- [ ] Tests de autenticación (login, logout, verify)
- [ ] Tests de API críticas (users, visitas)
- [ ] Tests de servicios principales
- [ ] Tests de hooks personalizados
- [ ] Cobertura mínima: 30%

#### TypeScript
- [ ] Tipos de Supabase generados
- [ ] Strict mode activado en archivos críticos
- [ ] `as any` eliminados en archivos críticos

#### Deployment
- [ ] Variables de entorno configuradas en Vercel
- [ ] Build sin errores
- [ ] Tests pasando en CI/CD
- [ ] Documentación actualizada

---

## 🚀 Deploy a Producción

### Pre-Deploy Checklist

#### □ Verificar variables de entorno
```bash
# Vercel Dashboard → Settings → Environment Variables
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- JWT_SECRET (generado con: openssl rand -base64 32)
- JWT_EXPIRES_IN
- UPSTASH_REDIS_REST_URL
- UPSTASH_REDIS_REST_TOKEN
- LOG_LEVEL=info
```

#### □ Ejecutar tests
```bash
npm run test
```

#### □ Build local
```bash
npm run build
```

#### □ Verificar linter
```bash
npm run lint
```

#### □ Deploy a staging primero
```bash
vercel --env staging
```

#### □ Pruebas en staging
- [ ] Login/Logout funciona
- [ ] CRUD de usuarios funciona
- [ ] Dashboard carga correctamente
- [ ] Rate limiting funciona
- [ ] RLS funciona (verificar permisos)

#### □ Deploy a producción
```bash
vercel --prod
```

---

## 📈 Monitoreo Post-Deploy

### Semana 1 Post-Deploy

#### □ Monitorear logs diarios
```bash
vercel logs
```

#### □ Verificar métricas de Vercel
- Response time
- Error rate
- Request count

#### □ Verificar Supabase
- Query performance
- RLS policies activas
- No errores de permisos

#### □ Verificar Rate Limiting
- Requests bloqueados
- False positives

---

## 📞 Contactos de Emergencia

### Si algo falla

1. **Rollback inmediato**
   ```bash
   vercel rollback
   ```

2. **Verificar logs**
   ```bash
   vercel logs --follow
   ```

3. **Contactar equipo**
   - [Email/Slack del equipo]

---

**Última Actualización:** 29 de Octubre, 2025  
**Próxima Revisión:** Después de Fase 1

