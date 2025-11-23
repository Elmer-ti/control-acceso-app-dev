# 📋 BRIEFING: Proyecto Móvil PWA para Residentes

**Para**: Desarrollador/Agente que implementará el proyecto móvil  
**Proyecto Base**: ControlAcceso V2 (AccessHub)  
**Fecha**: Enero 2025  
**Modalidad**: Proyecto desde cero basado en este briefing y el informe técnico

---

## 🎯 OBJETIVO

Crear una **Progressive Web App (PWA)** privada que permita a los residentes gestionar sus visitas, autorizaciones y perfil desde sus teléfonos móviles. La app se instalará mediante QR y NO será publicada en marketplace (distribución privada).

**Documento de referencia completo**: Ver `docs/INFORME-PROYECTO-MOVIL-RESIDENTES.md` para todos los detalles técnicos.

---

## 📚 CONTEXTO Y ACCESO

### Información del Proyecto Base

**Repositorio Next.js**: ControlAcceso V2 (AccessHub)
- **Framework**: Next.js 15.5.4 (App Router)
- **Tecnologías**: React 19, TypeScript, MUI v7, Tailwind CSS v4
- **Backend**: Supabase (PostgreSQL)
- **Autenticación**: JWT personalizado

**Estructura existente que puedes revisar**:
```
app/
├── (auth)/              # Panel administrativo (no tocar)
├── (public)/            # Login público (reutilizar lógica)
├── resident/            # ✅ RUTAS RESIDENTE YA EXISTEN (stubs)
│   ├── layout.tsx       # Layout con bottom nav (implementado)
│   ├── dashboard/       # Stub - necesita contenido
│   ├── visitas/         # Stub - necesita contenido
│   ├── autorizaciones/  # Stub - necesita contenido
│   ├── notificaciones/  # Stub - necesita contenido
│   └── perfil/          # Stub - necesita contenido
├── api/                 # API Routes existentes
├── context/             # AuthContext (reutilizar)
└── lib/                 # Utilidades (supabase.ts, auth.ts, theme.ts)
```

**⚠️ IMPORTANTE**: Las rutas residente ya existen pero son **stubs** (pantallas vacías). Tu tarea es implementar el contenido y funcionalidad completa.

---

## 🔑 CREDENCIALES Y CONFIGURACIÓN

### Supabase

**Credenciales** (desde `app/lib/supabase.ts`):
```env
NEXT_PUBLIC_SUPABASE_URL=https://dokosvvtuzfggidilycs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s
```

**Base de datos**:
- Revisar esquema en `database-docs/schema-diagram.mmd`
- Tablas principales: `usuarios`, `residentes`, `visitas`
- **⚠️ REQUIERE MIGRACIONES** (ver sección Base de Datos)

### Deploy

**Plataforma**: Vercel
**Dominio**: Confirmar dominio de producción antes de generar QR

---

## ✅ DECISIONES YA TOMADAS

### 1. Tecnología
- ✅ **PWA** (no app nativa)
- ✅ **next-pwa** para service worker
- ✅ **MUI + Tailwind** (ya instalados)
- ✅ **TypeScript** obligatorio

### 2. Branding
- **Nombre**: "AccessHub Residentes"
- **Primary color**: `#1976d2`
- **Secondary color**: `#dc004e`
- **Start URL**: `/resident/dashboard`

### 3. Navegación
- ✅ Bottom navigation con 5 tabs:
  1. Inicio (Dashboard)
  2. Visitas
  3. Aprobar (Autorizaciones)
  4. Alertas (Notificaciones)
  5. Perfil

### 4. Autenticación
- Usar sistema JWT existente (`app/context/AuthContext.tsx`)
- Extender para detectar rol "Residente" (nivel_seguridad = 2)
- Redirigir residentes a `/resident/dashboard`

---

## 📋 TAREAS PRIORIZADAS

### FASE 1: Preparación y Migraciones (2-3 días)

#### 1.1 Base de Datos

**EJECUTAR ESTAS MIGRACIONES SQL EN SUPABASE** (SQL Editor):

```sql
-- 1. Agregar usuario_id a residentes
ALTER TABLE residentes
ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id);

CREATE INDEX IF NOT EXISTS idx_residentes_usuario_id ON residentes(usuario_id);

-- 2. Crear tabla autorizaciones_visitas
CREATE TABLE IF NOT EXISTS autorizaciones_visitas (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  visita_id INT REFERENCES visitas(id),
  codigo_qr VARCHAR(100) UNIQUE,
  fecha_autorizacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_expiracion TIMESTAMPTZ,
  estado VARCHAR(20) DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobada', 'rechazada', 'expirada')),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_autorizaciones_residente ON autorizaciones_visitas(residente_id);
CREATE INDEX IF NOT EXISTS idx_autorizaciones_visita ON autorizaciones_visitas(visita_id);
CREATE INDEX IF NOT EXISTS idx_autorizaciones_codigo_qr ON autorizaciones_visitas(codigo_qr);

-- 3. Crear tabla notificaciones_residentes
CREATE TABLE IF NOT EXISTS notificaciones_residentes (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  tipo VARCHAR(50) NOT NULL CHECK (tipo IN ('visita_programada', 'visita_aprobada', 'recordatorio', 'alerta', 'autorizacion_pendiente')),
  titulo VARCHAR(200) NOT NULL,
  mensaje TEXT NOT NULL,
  leido BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notificaciones_residente ON notificaciones_residentes(residente_id);
CREATE INDEX IF NOT EXISTS idx_notificaciones_leido ON notificaciones_residentes(leido);
CREATE INDEX IF NOT EXISTS idx_notificaciones_tipo ON notificaciones_residentes(tipo);

-- 4. Habilitar RLS en residentes
ALTER TABLE residentes ENABLE ROW LEVEL SECURITY;

-- Nota: Las políticas RLS se crearán después de validar el sistema de auth
-- Ver sección RLS más adelante
```

**Validar**:
- [ ] Migraciones ejecutadas sin errores
- [ ] Índices creados correctamente
- [ ] Tablas visibles en Supabase Table Editor

---

#### 1.2 Configuración PWA Base

**Instalar dependencia**:
```bash
npm install next-pwa
```

**Crear `app/manifest.json`**:
```json
{
  "name": "AccessHub Residentes",
  "short_name": "AccessHub",
  "description": "Control de acceso y gestión de visitas para residentes",
  "start_url": "/resident/dashboard",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#1976d2",
  "orientation": "portrait",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "any maskable"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "any maskable"
    }
  ]
}
```

**Actualizar `next.config.ts`**:
```typescript
import type { NextConfig } from 'next';
import withPWA from 'next-pwa';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'dokosvvtuzfggidilycs.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },

  env: {
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || 'ControlAcceso Pro',
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION || '2.0.0',
  },

  async redirects() {
    return [
      {
        source: '/',
        destination: '/dashboard',
        permanent: false,
      },
    ];
  },
};

// Configuración PWA
const pwaConfig = withPWA({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development', // Deshabilitar en desarrollo para evitar conflictos
});

export default pwaConfig(nextConfig);
```

**Verificar iconos**:
- [ ] `public/icons/icon-192.png` existe y es válido
- [ ] `public/icons/icon-512.png` existe y es válido
- Si no existen o son de baja calidad, generarlos desde logo fuente

**Validar PWA**:
```bash
npm run build
npm start
# Abrir Chrome DevTools → Lighthouse → PWA audit
# Score debe ser ≥ 90
```

---

#### 1.3 Crear Tema Mobile

**Crear `app/lib/mobile-theme.ts`**:
```typescript
'use client';

import { createTheme } from '@mui/material/styles';

const mobileTheme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      'Oxygen',
      'Ubuntu',
      'Cantarell',
      'sans-serif',
    ].join(','),
    h4: {
      fontSize: '1.5rem',
      fontWeight: 600,
    },
    h5: {
      fontSize: '1.25rem',
      fontWeight: 600,
    },
    h6: {
      fontSize: '1.1rem',
      fontWeight: 600,
    },
    body1: {
      fontSize: '1rem',
    },
    body2: {
      fontSize: '0.9rem',
    },
  },
  shape: {
    borderRadius: 12, // Más redondeado para móvil
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 12,
          padding: '10px 24px',
          fontSize: '1rem',
          fontWeight: 500,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
  },
});

export default mobileTheme;
```

**Corregir import en `app/resident/layout.tsx`**:
```typescript
// Cambiar esta línea:
import mobileTheme from '@/app/lib/mobile-theme';

// Si el archivo ya existe, verificar que la ruta sea correcta
```

---

### FASE 2: Autenticación y Redirecciones (2 días)

#### 2.1 Extender AuthContext

**Actualizar `app/context/AuthContext.tsx`**:

Agregar función helper para detectar si es residente:

```typescript
// Agregar después de la interfaz AuthContextType
export function isResidente(user: User | null): boolean {
  if (!user || !user.perfil) return false;
  // El perfil "Residente" tiene nivel_seguridad = 2
  return user.perfil.nivel_seguridad === 2;
}

// Exportar helper
export { isResidente };
```

#### 2.2 Actualizar Login para Redirección

**Actualizar `app/api/auth/login/route.ts`**:

Agregar lógica de redirección después del login exitoso:

```typescript
// Después de verificar credenciales y generar token
// Agregar:

import { isResidente } from '@/app/context/AuthContext';

// En la respuesta exitosa:
const redirectPath = isResidente({ perfil: userData.perfil } as any) 
  ? '/resident/dashboard' 
  : '/dashboard';

return NextResponse.json({
  success: true,
  token,
  user: userData,
  redirect: redirectPath, // Nueva propiedad
});
```

#### 2.3 Actualizar Middleware

**Actualizar `app/middleware.ts`**:

Agregar redirecciones por rol:

```typescript
// Después de verificar token y agregar headers
// Agregar:

// Obtener nivel de seguridad del usuario (necesitas obtenerlo del token o hacer query)
// Por ahora, asumimos que está en el header x-user-perfil-level
// Si no está, necesitarás agregarlo en el endpoint de login

const userLevel = parseInt(request.headers.get('x-user-perfil-level') || '0');

// Proteger rutas residente
if (pathname.startsWith('/resident/')) {
  if (userLevel !== 2) {
    // No es residente, redirigir a dashboard admin
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
}

// Proteger rutas admin
const adminPaths = ['/dashboard', '/usuarios', '/residentes', '/visitas', '/bitacora'];
if (adminPaths.some(path => pathname === path || pathname.startsWith(path + '/'))) {
  if (pathname !== '/resident/dashboard' && userLevel === 2) {
    // Es residente intentando acceder a admin, redirigir a dashboard residente
    return NextResponse.redirect(new URL('/resident/dashboard', request.url));
  }
}
```

**⚠️ NOTA**: Necesitarás modificar el endpoint de login para incluir `nivel_seguridad` en el token o en la respuesta.

#### 2.4 Actualizar Login Frontend

**Actualizar `app/(public)/login/page.tsx`**:

Después del login exitoso, redirigir según la propiedad `redirect`:

```typescript
// En la función handleLogin:
const result = await login(username, password);

if (result.success) {
  // Obtener redirect de la respuesta (necesitarás actualizar AuthContext para retornarlo)
  const redirectPath = response.data?.redirect || '/dashboard';
  router.push(redirectPath);
}
```

---

### FASE 3: Landing de Instalación (2 días)

#### 3.1 Crear Segmento (install)

**Crear `app/(install)/layout.tsx`**:
```typescript
export default function InstallLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f5' }}>
      {children}
    </div>
  );
}
```

**Crear `app/(install)/page.tsx`**:

Implementar detección de OS y mostrar instrucciones:

```typescript
'use client';

import { useEffect, useState } from 'react';
import { Box, Typography, Button, Paper, Stepper, Step, StepLabel } from '@mui/material';
import { PhoneAndroid, PhoneIphone, Computer } from '@mui/icons-material';

type OS = 'android' | 'ios' | 'desktop' | 'unknown';

export default function InstallPage() {
  const [os, setOs] = useState<OS>('unknown');
  const [canInstall, setCanInstall] = useState(false);

  useEffect(() => {
    // Detectar OS
    const userAgent = navigator.userAgent.toLowerCase();
    const isAndroid = /android/.test(userAgent);
    const isIOS = /iphone|ipad|ipod/.test(userAgent);
    const isMobile = isAndroid || isIOS;

    if (isAndroid) setOs('android');
    else if (isIOS) setOs('ios');
    else if (!isMobile) setOs('desktop');
    else setOs('unknown');

    // Detectar si se puede instalar (PWA prompt)
    let deferredPrompt: any;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      setCanInstall(true);
    });
  }, []);

  const handleInstall = async () => {
    // Trigger PWA install prompt (Android)
    // Implementar según next-pwa
  };

  return (
    <Box sx={{ p: 3, maxWidth: 600, mx: 'auto', mt: 4 }}>
      <Typography variant="h4" gutterBottom align="center">
        Instala AccessHub
      </Typography>
      <Typography variant="body1" color="text.secondary" align="center" sx={{ mb: 4 }}>
        Gestiona tus visitas y autorizaciones desde tu teléfono
      </Typography>

      {os === 'android' && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <PhoneAndroid sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
          <Typography variant="h6" gutterBottom>Android</Typography>
          {canInstall ? (
            <Button variant="contained" fullWidth onClick={handleInstall}>
              Instalar aplicación
            </Button>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Abre este enlace en Chrome y busca el banner "Instalar" en la barra de direcciones.
            </Typography>
          )}
        </Paper>
      )}

      {os === 'ios' && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <PhoneIphone sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
          <Typography variant="h6" gutterBottom>iOS (iPhone/iPad)</Typography>
          <Stepper orientation="vertical" activeStep={-1}>
            <Step>
              <StepLabel>Toca el botón "Compartir" (icono cuadrado con flecha hacia arriba)</StepLabel>
            </Step>
            <Step>
              <StepLabel>Desplázate y selecciona "Añadir a pantalla de inicio"</StepLabel>
            </Step>
            <Step>
              <StepLabel>Personaliza el nombre si lo deseas y toca "Añadir"</StepLabel>
            </Step>
          </Stepper>
        </Paper>
      )}

      {os === 'desktop' && (
        <Paper sx={{ p: 3 }}>
          <Computer sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
          <Typography variant="h6" gutterBottom>Escritorio</Typography>
          <Typography variant="body2" color="text.secondary">
            Esta aplicación está diseñada para dispositivos móviles. Por favor, accede desde tu teléfono.
          </Typography>
        </Paper>
      )}
    </Box>
  );
}
```

#### 3.2 Generar QR

**Crear `scripts/generate-qr.js`**:
```javascript
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const installUrl = process.env.NEXT_PUBLIC_APP_URL 
  ? `${process.env.NEXT_PUBLIC_APP_URL}/install`
  : 'https://tu-dominio.com/install'; // Cambiar por dominio real

const outputPath = path.join(__dirname, '../public/qr/install-qr.png');

// Asegurar que el directorio existe
const qrDir = path.dirname(outputPath);
if (!fs.existsSync(qrDir)) {
  fs.mkdirSync(qrDir, { recursive: true });
}

QRCode.toFile(
  outputPath,
  installUrl,
  {
    width: 512,
    margin: 4,
    color: {
      dark: '#000000',
      light: '#FFFFFF'
    }
  },
  (err) => {
    if (err) {
      console.error('Error generando QR:', err);
      process.exit(1);
    }
    console.log('✅ QR generado exitosamente en:', outputPath);
    console.log('URL codificada:', installUrl);
  }
);
```

**Instalar dependencia**:
```bash
npm install qrcode @types/qrcode --save-dev
```

**Agregar script a `package.json`**:
```json
{
  "scripts": {
    "generate-qr": "node scripts/generate-qr.js"
  }
}
```

**Ejecutar**:
```bash
npm run generate-qr
```

---

### FASE 4: Implementar Pantallas Residente (1-2 semanas)

**Prioridad**: Implementar contenido de las pantallas que ya existen como stubs.

#### 4.1 Dashboard (`app/resident/dashboard/page.tsx`)

**Funcionalidades**:
- Mostrar resumen: próximas visitas, pendientes de aprobar, notificaciones no leídas
- Cards informativos
- Accesos rápidos

**Consultas Supabase**:
```typescript
// Próximas visitas
const { data: proximasVisitas } = await supabase
  .from('visitas')
  .select('*')
  .eq('residente_id', residenteId)
  .gte('fecha_visita', new Date().toISOString().split('T')[0])
  .order('fecha_visita', { ascending: true })
  .limit(5);

// Pendientes de aprobar
const { data: pendientes } = await supabase
  .from('autorizaciones_visitas')
  .select('*, visitas(*)')
  .eq('residente_id', residenteId)
  .eq('estado', 'pendiente')
  .limit(5);

// Notificaciones no leídas
const { data: notificaciones } = await supabase
  .from('notificaciones_residentes')
  .select('*')
  .eq('residente_id', residenteId)
  .eq('leido', false)
  .limit(5);
```

#### 4.2 Visitas (`app/resident/visitas/page.tsx`)

**Funcionalidades**:
- Listar todas las visitas del residente
- Filtros: Próximas, Historial, Todas
- Ver detalles de visita
- Estado: Programada, Aprobada, Completada, Cancelada

#### 4.3 Autorizaciones (`app/resident/autorizaciones/page.tsx`)

**Funcionalidades**:
- Listar visitas pendientes de aprobar
- Aprobar/Rechazar visita
- Generar QR para visitante (después de aprobar)
- Ver historial de autorizaciones

#### 4.4 Notificaciones (`app/resident/notificaciones/page.tsx`)

**Funcionalidades**:
- Listar todas las notificaciones
- Marcar como leída
- Filtrar por tipo
- Badge con contador en navegación

#### 4.5 Perfil (`app/resident/perfil/page.tsx`)

**Funcionalidades**:
- Mostrar datos del residente
- Editar: nombre, teléfono, email, dirección
- Solo lectura: número de residencia, tipo de residente, fecha de ingreso
- Cambiar contraseña (si aplica)

**RLS**: Asegurar que el residente solo pueda editar sus propios datos.

---

### FASE 5: RLS y Seguridad (2-3 días)

**⚠️ IMPORTANTE**: Verificar sistema de autenticación antes de aplicar RLS.

**Si usas JWT personalizado** (no Supabase Auth):
- RLS no funcionará con `auth.uid()` directamente
- Necesitarás crear funciones custom o usar triggers

**Si migras a Supabase Auth**:
- Aplicar políticas RLS estándar (ver `INFORME-PROYECTO-MOVIL-RESIDENTES.md` sección 4.2)

**Políticas RLS sugeridas** (solo si usas Supabase Auth):
```sql
-- RLS en residentes
ALTER TABLE residentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Residentes ven solo sus datos"
ON residentes FOR SELECT
USING (
  usuario_id = (
    SELECT id FROM usuarios
    WHERE uuid = auth.uid()
  )
);

CREATE POLICY "Residentes actualizan su perfil"
ON residentes FOR UPDATE
USING (
  usuario_id = (
    SELECT id FROM usuarios
    WHERE uuid = auth.uid()
  )
);

-- Similar para otras tablas (ver informe completo)
```

---

### FASE 6: QA y Validación (1 semana)

**Checklist**:
- [ ] Lighthouse PWA score ≥ 90
- [ ] Instalación Android funciona (Chrome)
- [ ] Instalación iOS funciona (Safari)
- [ ] Login residente funciona
- [ ] Redirección a `/resident/dashboard` correcta
- [ ] Dashboard muestra datos correctos
- [ ] Visitas se listan correctamente
- [ ] Autorizaciones funcionan
- [ ] Notificaciones se marcan como leídas
- [ ] Perfil se actualiza correctamente
- [ ] RLS bloquea acceso a otros residentes
- [ ] Performance acceptable (FCP < 2s)

---

## 📝 NOTAS IMPORTANTES

### Estilo de Código
- Usar TypeScript estricto
- Seguir estructura existente del proyecto
- Reutilizar componentes de `app/components/` cuando sea posible
- Usar `@mui/material` para UI mobile-first
- Seguir las reglas del proyecto (ver `.cursorrules` si existe)

### Autenticación
- El proyecto usa **JWT personalizado**, NO Supabase Auth directamente
- Revisar `app/lib/auth.ts` para funciones de JWT
- Revisar `app/api/auth/login/route.ts` para entender el flujo

### Base de Datos
- Usar `supabaseAdmin()` para operaciones del servidor (ver `app/lib/supabase.ts`)
- Castear a `any` si hay errores de tipos temporalmente (según reglas del proyecto)
- Revisar `app/services/` para ver patrones de queries existentes

### Next.js 15
- Los params en route handlers son Promises → siempre `await`
- No existe `request.ip` → usar headers `x-forwarded-for` o `x-real-ip`

---

## 🚀 CÓMO EMPEZAR

1. **Revisar el informe completo**: `docs/INFORME-PROYECTO-MOVIL-RESIDENTES.md`
2. **Clonar/Acceder al repositorio** (si trabajas en proyecto separado, crear nuevo repo Next.js 15)
3. **Ejecutar migraciones SQL** en Supabase
4. **Instalar dependencias**: `npm install` + `npm install next-pwa`
5. **Seguir Fases 1-6 en orden**

---

## ❓ PREGUNTAS FRECUENTES

**Q: ¿Trabajo en el mismo repositorio o creo uno nuevo?**  
A: Trabaja en el **mismo repositorio**. Las rutas residente ya existen como stubs.

**Q: ¿Puedo modificar código existente?**  
A: Sí, pero solo:
- Rutas residente (implementar contenido)
- AuthContext (extender para detectar residente)
- Middleware (agregar redirecciones)
- Login API (agregar redirect)

**Q: ¿Qué pasa si encuentro bugs en el código existente?**  
A: Documenta y corrige solo lo necesario para que la app móvil funcione.

**Q: ¿Necesito acceso al proyecto Supabase?**  
A: Sí, necesitas ejecutar las migraciones SQL. Si no tienes acceso, pide las credenciales.

---

## 📞 SOPORTE

**Documentación de referencia**:
- `docs/INFORME-PROYECTO-MOVIL-RESIDENTES.md` - Informe técnico completo
- `docs/PLAN-MOVIL-RESIDENTES.md` - Plan original
- `README.md` - Documentación general del proyecto

**Archivos clave a revisar**:
- `app/middleware.ts` - Middleware de autenticación
- `app/context/AuthContext.tsx` - Contexto de autenticación
- `app/lib/supabase.ts` - Cliente Supabase
- `app/lib/auth.ts` - Funciones JWT

---

**✅ LISTO PARA EMPEZAR**: Sigue las fases en orden y consulta el informe técnico cuando necesites más detalles.











