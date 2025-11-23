# 📱 INFORME TÉCNICO: Proyecto Móvil para Residentes

**Fecha**: 31 de Enero 2025  
**Proyecto Base**: ControlAcceso V2 (AccessHub)  
**Objetivo**: Crear aplicación móvil PWA privada para residentes

---

## 1. ACCESOS Y CONTEXTO

### 1.1 Repositorio Next.js Actual

**Estado**: ✅ Revisado y documentado

**Información del proyecto**:
- **Nombre**: `controlacceso-v2`
- **Versión**: `0.1.0`
- **Framework**: Next.js 15.5.4 (App Router)
- **React**: 19.1.0
- **TypeScript**: ✅ Habilitado
- **UI Framework**: @mui/material v7.3.4 + Tailwind CSS v4

**Estructura clave**:
```
app/
├── (auth)/              # Panel administrativo (dashboard, usuarios, visitas, residentes, bitacora)
├── (public)/            # Rutas públicas (login, register, forgot-password, reset-password)
├── resident/            # ✅ YA EXISTE: Rutas residente (dashboard, visitas, autorizaciones, notificaciones, perfil)
├── api/                 # API Routes (auth, users, residentes, visitas, etc.)
├── components/          # Componentes reutilizables
├── context/             # AuthContext existente
├── lib/                 # Utilidades (supabase.ts, auth.ts, theme.ts)
├── middleware.ts        # ✅ Existe middleware de autenticación
└── layout.tsx           # Layout raíz con ThemeProvider y AuthProvider
```

**Archivos críticos revisados**:
- ✅ `package.json` - Dependencias documentadas
- ✅ `next.config.ts` - Configuración revisada
- ✅ `app/middleware.ts` - Protección de rutas implementada
- ✅ `app/context/AuthContext.tsx` - Sistema de autenticación JWT
- ✅ `app/lib/supabase.ts` - Cliente Supabase configurado
- ✅ `app/lib/theme.ts` - Tema MUI con primary: `#1976d2`

**⚠️ Nota importante**: El archivo `app/resident/layout.tsx` referencia `@/app/lib/mobile-theme` que **no existe**. Será necesario crearlo o usar `theme.ts` existente.

---

### 1.2 Supabase

**Credenciales actuales** (desde `app/lib/supabase.ts` y `env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://dokosvvtuzfggidilycs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAxOTUzMDUsImV4cCI6MjA3NTc3MTMwNX0.ELoAjui0o1duXMLki4MpC4b774Em8vJMPFdx-zStMik
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s
```

**Tablas existentes confirmadas** (desde `database-docs/schema-diagram.mmd`):
- ✅ `usuarios` - Con campos: `id`, `uuid`, `email`, `username`, `rol_id`, `perfil_id`, `estado`
- ✅ `residentes` - Con campos: `id`, `nombre`, `apellido_paterno`, `documento`, `email`, `telefono`, etc.
- ✅ `visitas` - Relacionada con `residentes` vía `residente_id`
- ✅ `roles` - Catálogo de roles (nivel 2-10)
- ✅ `perfiles` - Catálogo de perfiles (incluye "Residente" con nivel_seguridad: 2)

**⚠️ TABLA FALTANTE - Relación Usuario ↔ Residente**:
- ❌ **NO existe** la columna `usuario_id` en la tabla `residentes`
- ⚠️ **REQUIERE MIGRACIÓN**: Agregar `usuario_id INT REFERENCES usuarios(id)` a `residentes`

**Estado RLS**:
- ⚠️ **No confirmado si RLS está habilitado** en tablas. Necesita verificación y políticas según `PLAN-MOVIL-RESIDENTES.md`.

**Esquema referencia**:
- Ver `database-docs/schema-diagram.mmd` para relaciones completas
- Ver `scripts/database/roles-recomendados.sql` para roles/perfiles

---

### 1.3 Deploy Actual

**Plataforma**: Vercel (confirmado en `VERCEL_ENV_VARIABLES.txt` y `README.md`)

**Dominios** (a confirmar con el equipo):
- **Producción**: `https://tu-dominio-vercel.vercel.app` (o dominio personalizado)
- **Staging/Preview**: Auto-generado por Vercel

**Variables de entorno en Vercel**:
- ✅ `NEXT_PUBLIC_SUPABASE_URL`
- ✅ `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- ✅ `SUPABASE_SERVICE_ROLE_KEY`
- ✅ `JWT_SECRET`
- ✅ `JWT_EXPIRES_IN`

**⚠️ Acción requerida**: Confirmar dominio de producción final para QR de instalación PWA.

---

## 2. DECISIONES RÁPIDAS (PWA E INSTALACIÓN)

### 2.1 Nombre y Branding

**Nombre propuesto**:
- **Nombre largo**: "AccessHub Residentes"
- **Nombre corto**: "AccessHub" (o "AH Residentes")
- **Descripción**: "Control de acceso y gestión de visitas para residentes"

**Branding actual** (desde `app/page.tsx` y `app/lib/theme.ts`):
- **Primary color**: `#1976d2` (azul Material UI)
- **Secondary color**: `#dc004e` (rosa/rojo)
- **Background default**: `#f5f5f5`
- **Background paper**: `#ffffff`
- **Typography**: Sistema (-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, etc.)

**Colores PWA recomendados** (basados en tema actual):
```json
{
  "theme_color": "#1976d2",
  "background_color": "#ffffff",
  "primary": "#1976d2",
  "secondary": "#dc004e"
}
```

**✅ Decisión**: Usar colores existentes para mantener consistencia de marca.

---

### 2.2 Icono Fuente

**Estado actual**:
- ✅ Existen iconos PWA en `public/icons/`:
  - `icon-192.png` (192x192)
  - `icon-512.png` (512x512)
- ✅ Favicon en `app/favicon.ico`

**⚠️ Acción requerida**:
1. **Verificar calidad** de iconos existentes (¿son maskable? ¿tienen padding adecuado?)
2. **Generar iconos adicionales** si faltan:
   - `icon-192.png` (maskable) ✅ Ya existe
   - `icon-512.png` (maskable) ✅ Ya existe
   - Splash screens iOS (si aplica)

**Recomendación**: Revisar `public/icons/` y generar desde fuente SVG/PNG ≥1024px si es necesario.

**Sugerencia**: Si tienes un logo SVG o PNG de alta resolución, puedo generar los iconos con las especificaciones correctas.

---

### 2.3 Service Worker

**Recomendación**: ✅ **Usar `next-pwa`** para velocidad inicial

**Justificación**:
- Ya usas Next.js 15 (compatible)
- Configuración rápida (2-3 archivos)
- Soporte offline básico automático
- Cache estrategia configurable

**Alternativa**: Configuración manual con `workbox` (más control, más trabajo)

**Dependencia a instalar**:
```bash
npm install next-pwa
```

**✅ Decisión**: Implementar con `next-pwa`.

---

### 2.4 Start URL Residentes

**Confirmado**: ✅ `start_url: "/resident/dashboard"`

**Ruta existente**: `app/resident/dashboard/page.tsx` (ya existe como stub/placeholder)

**Flujo esperado**:
1. Usuario instala PWA
2. Abre app → redirige a `/login` (si no autenticado)
3. Login exitoso → redirige a `/resident/dashboard`
4. Middleware verifica rol y redirige según perfil

---

### 2.5 Landing de Instalación

**Ruta propuesta**: `/install` (dentro de segmento `(install)`)

**Dominio para QR**: 
- ⚠️ **Pendiente confirmar**: `https://tu-dominio-produccion.com/install`
- O usar dominio Vercel: `https://controlacceso-v2.vercel.app/install`

**Funcionalidades de landing**:
1. Detectar OS (User-Agent)
2. Mostrar instrucciones específicas:
   - **Android (Chrome)**: Botón "Instalar app" (PWA prompt nativo)
   - **iOS (Safari)**: Instrucciones paso a paso "Compartir → Añadir a pantalla de inicio"
   - **Desktop**: Mensaje informativo (o bloquear instalación)

**Copy sugerido**:
- **Título**: "Instala AccessHub en tu móvil"
- **Subtítulo**: "Gestiona tus visitas y autorizaciones desde tu teléfono"
- **CTA Android**: "Instalar aplicación"
- **CTA iOS**: "Cómo instalar" (expandir instrucciones)
- **Mensaje desktop**: "Esta aplicación está diseñada para dispositivos móviles"

**✅ Decisión**: Crear segmento `(install)` con landing responsive y detección OS.

---

## 3. AUTENTICACIÓN Y RUTAS

### 3.1 Roles y Distinción Admin vs Residente

**Sistema actual** (desde `app/context/AuthContext.tsx` y `app/middleware.ts`):

**Estructura de usuario**:
```typescript
interface User {
  id: number;
  username: string;
  email: string;
  rol_id: number;      // FK a tabla roles
  perfil_id: number;   // FK a tabla perfiles
  rol?: { nombre: string };
  perfil?: { nombre: string; nivel_seguridad: number };
}
```

**Middleware actual** (`app/middleware.ts`):
- ✅ Verifica token JWT
- ✅ Agrega headers: `x-user-id`, `x-user-rol`, `x-user-perfil`
- ⚠️ **NO redirige por rol** actualmente (todas las rutas protegidas van a `/dashboard`)

**Perfil "Residente"** (desde `scripts/database/roles-recomendados.sql`):
```sql
-- Perfil Residente existe con:
nombre: 'Residente'
nivel_seguridad: 2
modulos_acceso: ['dashboard', 'visitas']
```

**⚠️ ACCIÓN REQUERIDA**:
1. **Extender AuthContext** para detectar si usuario es residente (por `perfil_id` o `rol_id`)
2. **Ajustar middleware** para redirigir:
   - Admin/perfiles altos → `/dashboard`
   - Residente (nivel 2) → `/resident/dashboard`
3. **Ajustar login** (`app/api/auth/login/route.ts`) para incluir redirección según rol

**Rutas protegidas actuales** (`app/middleware.ts`):
```typescript
const protectedPaths = [
  '/dashboard', '/usuarios', '/visitas', '/residentes', '/bitacora',
  '/api/users', '/api/visitas', '/api/residentes', '/api/bitacora'
];
```

**Rutas públicas**:
```typescript
const publicPaths = [
  '/login', '/register', '/forgot-password', '/reset-password',
  '/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password'
];
```

**✅ Decisión**: Implementar lógica de redirección por rol en middleware y AuthContext.

---

### 3.2 Modelo Usuario ↔ Residente

**Estado actual**:
- ❌ **NO existe** columna `usuario_id` en tabla `residentes`
- ✅ Tabla `residentes` existe con campos básicos
- ✅ Tabla `usuarios` existe con `id` (INT) y `uuid` (UUID)

**Relación propuesta** (desde `PLAN-MOVIL-RESIDENTES.md`):
```sql
ALTER TABLE residentes
ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id);
```

**Verificación adicional necesaria**:
- Confirmar si `usuarios.uuid` corresponde a `auth.uid()` de Supabase Auth
- Si usas autenticación JWT personalizada (no Supabase Auth), la relación será directa `residentes.usuario_id → usuarios.id`

**⚠️ ACCIÓN REQUERIDA**:
1. **Ejecutar migración SQL** para agregar `usuario_id` a `residentes`
2. **Migrar datos existentes** (si hay residentes sin usuario asociado)
3. **Crear función/vista** para obtener residente por `auth.uid()` o `usuarios.id`

**Migración sugerida**:
```sql
-- 1. Agregar columna
ALTER TABLE residentes
ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id);

-- 2. Crear índice
CREATE INDEX IF NOT EXISTS idx_residentes_usuario_id ON residentes(usuario_id);

-- 3. Función helper (opcional)
CREATE OR REPLACE FUNCTION get_residente_by_usuario_id(p_usuario_id INT)
RETURNS TABLE (
  id INT,
  nombre VARCHAR,
  apellido_paterno VARCHAR,
  email VARCHAR,
  -- ... otros campos
) AS $$
BEGIN
  RETURN QUERY
  SELECT r.*
  FROM residentes r
  WHERE r.usuario_id = p_usuario_id
    AND r.estado = 'activo';
END;
$$ LANGUAGE plpgsql;
```

**✅ Decisión**: Implementar migración y función helper.

---

### 3.3 Redirecciones

**Flujo propuesto**:

1. **Usuario accede a `/login`** → Login normal
2. **Login exitoso** → Verificar `perfil_id` o `nivel_seguridad`:
   - Si `nivel_seguridad >= 3` → Redirigir a `/dashboard` (admin)
   - Si `nivel_seguridad = 2` (Residente) → Redirigir a `/resident/dashboard`
3. **Middleware en rutas**:
   - `/resident/*` → Verificar que `nivel_seguridad = 2`, si no → redirigir a `/dashboard`
   - `/dashboard`, `/usuarios`, etc. → Verificar que `nivel_seguridad >= 3`, si no → redirigir a `/resident/dashboard`

**Implementación sugerida** (en `app/api/auth/login/route.ts`):
```typescript
// Después de login exitoso
const redirectPath = user.perfil?.nivel_seguridad === 2 
  ? '/resident/dashboard' 
  : '/dashboard';

return NextResponse.json({
  success: true,
  token,
  user,
  redirect: redirectPath
});
```

**Middleware actualizado** (extensión de `app/middleware.ts`):
```typescript
// Agregar después de verificar token
const userLevel = parseInt(request.headers.get('x-user-perfil-level') || '0');

if (pathname.startsWith('/resident/') && userLevel !== 2) {
  return NextResponse.redirect(new URL('/dashboard', request.url));
}

if (pathname.startsWith('/dashboard') && pathname !== '/resident/dashboard' && userLevel === 2) {
  return NextResponse.redirect(new URL('/resident/dashboard', request.url));
}
```

**✅ Decisión**: Implementar redirecciones en login y middleware.

---

## 4. BASE DE DATOS Y RLS

### 4.1 Estado Actual de Tablas

**Tablas existentes confirmadas**:
- ✅ `residentes` - Estructura completa
- ✅ `visitas` - Con relación `residente_id`
- ✅ `usuarios` - Con `id`, `uuid`, `rol_id`, `perfil_id`
- ✅ `roles` - Catálogo
- ✅ `perfiles` - Catálogo (incluye "Residente")

**Tablas faltantes** (de `PLAN-MOVIL-RESIDENTES.md`):
- ❌ `autorizaciones_visitas` - Para pases temporales y QR
- ❌ `notificaciones_residentes` - Para notificaciones push/lectura

**⚠️ ACCIÓN REQUERIDA**:
1. **Crear tabla `autorizaciones_visitas`**:
```sql
CREATE TABLE IF NOT EXISTS autorizaciones_visitas (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  visita_id INT REFERENCES visitas(id),
  codigo_qr VARCHAR(100) UNIQUE,
  fecha_autorizacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_expiracion TIMESTAMPTZ,
  estado VARCHAR(20) DEFAULT 'pendiente',
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

2. **Crear tabla `notificaciones_residentes`**:
```sql
CREATE TABLE IF NOT EXISTS notificaciones_residentes (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  tipo VARCHAR(50),
  titulo VARCHAR(200),
  mensaje TEXT,
  leido BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

3. **Agregar `usuario_id` a `residentes`** (ya mencionado en 3.2)

**✅ Decisión**: Implementar SQL de creación de tablas y migración `usuario_id`.

---

### 4.2 Políticas RLS

**Estado actual**: ⚠️ **No confirmado si RLS está habilitado**

**Políticas requeridas** (desde `PLAN-MOVIL-RESIDENTES.md`):

**1. RLS en `residentes`**:
```sql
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
```

**2. RLS en `autorizaciones_visitas`**:
```sql
ALTER TABLE autorizaciones_visitas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Residentes gestionan sus autorizaciones"
ON autorizaciones_visitas FOR ALL
USING (
  residente_id IN (
    SELECT id FROM residentes
    WHERE usuario_id = (
      SELECT id FROM usuarios
      WHERE uuid = auth.uid()
    )
  )
);
```

**3. RLS en `notificaciones_residentes`**:
```sql
ALTER TABLE notificaciones_residentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Residentes ven sus notificaciones"
ON notificaciones_residentes FOR SELECT
USING (
  residente_id IN (
    SELECT id FROM residentes
    WHERE usuario_id = (
      SELECT id FROM usuarios
      WHERE uuid = auth.uid()
    )
  )
);
```

**⚠️ NOTA IMPORTANTE**: Las políticas asumen que usas **Supabase Auth** (`auth.uid()`). Si usas **JWT personalizado** (como parece ser el caso actual), necesitarás:
- Opción A: Migrar a Supabase Auth para residentes
- Opción B: Implementar RLS custom con funciones que usen `request.jwt.claim.user_id`

**✅ Decisión**: Verificar sistema de auth y aplicar políticas RLS correspondientes.

---

### 4.3 Ventana para Aplicar RLS

**Recomendación**: Aplicar RLS **después** de:
1. Crear tablas faltantes
2. Migrar `usuario_id` a `residentes`
3. Validar con cuentas de prueba (admin + residente)

**Cuentas de prueba sugeridas**:
- **Admin**: Usuario existente con `perfil_id` alto (nivel 7-10)
- **Residente**: Crear usuario con `perfil_id = 2` y asociar a un `residente` existente

**Validación**:
1. Login como residente → Solo debe ver su propio registro en `residentes`
2. Intentar acceder a otros residentes → Debe fallar con 403
3. Verificar que admin puede ver todos los residentes (política separada para admin)

**✅ Decisión**: Aplicar RLS en fase de pruebas con validación exhaustiva.

---

## 5. UI MÓVIL RESIDENTE

### 5.1 Navegación Inferior

**Estado actual**: ✅ **Ya implementada** en `app/resident/layout.tsx`

**Tabs definitivos** (desde código existente):
```typescript
const navigationItems = [
  { label: 'Inicio', value: '/resident/dashboard', icon: HomeIcon },
  { label: 'Visitas', value: '/resident/visitas', icon: EventIcon },
  { label: 'Aprobar', value: '/resident/autorizaciones', icon: CheckCircleIcon },
  { label: 'Alertas', value: '/resident/notificaciones', icon: NotificationsIcon },
  { label: 'Perfil', value: '/resident/perfil', icon: PersonIcon },
];
```

**Prioridad de implementación**:
1. ✅ **Dashboard** - Resumen y estadísticas (ya existe stub)
2. ✅ **Perfil** - Datos personales editables (ya existe stub)
3. ✅ **Visitas** - Historial y próximas (ya existe stub)
4. ✅ **Autorizaciones** - Aprobar visitas y generar QR (ya existe stub)
5. ✅ **Notificaciones** - Lista con badge (ya existe stub)

**✅ Decisión**: Mantener tabs actuales, implementar contenido de cada pantalla.

---

### 5.2 Paleta y Tipografía

**Estado actual**:
- ✅ Usa `@mui/material` v7.3.4 (confirmado en `package.json`)
- ✅ Tema definido en `app/lib/theme.ts`:
  - Primary: `#1976d2`
  - Secondary: `#dc004e`
  - Tipografía: Sistema de fuentes (-apple-system, etc.)
- ✅ Tailwind CSS v4 también instalado (usado en `globals.css`)

**⚠️ Problema detectado**: 
- `app/resident/layout.tsx` importa `mobileTheme` de `@/app/lib/mobile-theme` que **no existe**
- Actualmente usa `theme.ts` en el ThemeProvider del layout raíz

**Sugerencia**:
- Opción A: Crear `app/lib/mobile-theme.ts` con variante mobile del tema (colores más vibrantes, tipografía más grande)
- Opción B: Usar `theme.ts` existente (más simple, consistente con admin)

**✅ Decisión**: Crear `mobile-theme.ts` con ajustes mobile-friendly (tipografía más grande, espaciado más amplio).

---

### 5.3 Contenido de Secciones

**Textos sugeridos** (propuesta inicial):

#### Dashboard (`/resident/dashboard`):
- **Título**: "Bienvenido, [Nombre]"
- **Subtítulo**: "Resumen de tu actividad"
- **Cards**:
  - "Próximas visitas" → Contador + lista de 3 próximas
  - "Pendientes de aprobar" → Contador + link a autorizaciones
  - "Notificaciones no leídas" → Badge + link a notificaciones
- **Estado vacío**: "No hay visitas programadas"

#### Visitas (`/resident/visitas`):
- **Título**: "Mis Visitas"
- **Filtros**: "Próximas", "Historial", "Todas"
- **Estado vacío**: "No tienes visitas registradas"
- **Card de visita**: Nombre, fecha, hora, estado, acciones

#### Autorizaciones (`/resident/autorizaciones`):
- **Título**: "Autorizar Visitas"
- **Subtítulo**: "Visitas pendientes de aprobación"
- **Estado vacío**: "No hay solicitudes pendientes"
- **Acciones**: Aprobar, Rechazar, Generar QR

#### Notificaciones (`/resident/notificaciones`):
- **Título**: "Notificaciones"
- **Estado vacío**: "No tienes notificaciones"
- **Tipos**: Visita programada, Visita aprobada, Recordatorio, Alerta

#### Perfil (`/resident/perfil`):
- **Título**: "Mi Perfil"
- **Campos editables**: Nombre, Apellido, Teléfono, Email, Dirección
- **Campos solo lectura**: Número de residencia, Tipo de residente, Fecha de ingreso
- **Acciones**: Guardar cambios, Cambiar contraseña

**✅ Decisión**: Implementar textos y estados vacíos según propuesta.

---

## 6. DISTRIBUCIÓN POR QR Y DOCUMENTACIÓN

### 6.1 Estilo del QR

**Recomendación**: QR simple (negro sobre blanco) con margen adecuado

**Configuración sugerida**:
- **Color**: Negro (#000000) sobre fondo blanco (#FFFFFF)
- **Margen**: 4 módulos (según estándar QR)
- **Tamaño**: 256x256px mínimo (escalable)
- **Logo central** (opcional): Logo pequeño en centro (máx 30% del QR)

**Herramienta**: Ya tienes `react-qr-code` instalado (v2.0.18) en `package.json`

**Script sugerido** (`scripts/generate-qr.js`):
```javascript
const QRCode = require('qrcode');
const path = require('path');

const installUrl = process.env.NEXT_PUBLIC_APP_URL 
  ? `${process.env.NEXT_PUBLIC_APP_URL}/install`
  : 'https://tu-dominio.com/install';

QRCode.toFile(
  path.join(__dirname, '../public/qr/install-qr.png'),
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
    if (err) throw err;
    console.log('QR generado en public/qr/install-qr.png');
  }
);
```

**✅ Decisión**: QR simple sin logo central inicialmente (más compatible).

---

### 6.2 PDF Guía de Instalación

**Propuesta**: Crear PDF breve con instrucciones paso a paso

**Contenido sugerido**:
1. **Portada**: Logo + "AccessHub Residentes - Guía de Instalación"
2. **Android** (2 páginas):
   - Paso 1: Escanear QR
   - Paso 2: Abrir en Chrome
   - Paso 3: Tocar "Instalar" en el banner
   - Paso 4: Confirmar instalación
3. **iOS** (2 páginas):
   - Paso 1: Escanear QR con cámara
   - Paso 2: Abrir en Safari
   - Paso 3: Tocar "Compartir" (icono cuadrado con flecha)
   - Paso 4: Seleccionar "Añadir a pantalla de inicio"
   - Paso 5: Personalizar nombre y confirmar
4. **Troubleshooting**: Problemas comunes y soluciones

**Formato**: PDF A4, colores de marca, capturas de pantalla (mockups)

**Herramienta**: Puedo generar PDF con `pdfkit` o similar, o crear HTML/CSS para imprimir.

**✅ Decisión**: Crear PDF breve con instrucciones claras y visuales.

---

## 7. QA Y CRONOGRAMA

### 7.1 Dispositivos de Prueba

**Requisitos mínimos**:
- ✅ **1 Android** (Chrome 90+) - Para probar PWA prompt nativo
- ✅ **1 iPhone** (Safari iOS 14.4+) - Para probar "Añadir a pantalla de inicio"
- Opcional: Tablet Android/iOS para responsive

**Pruebas a realizar**:
1. Instalación desde QR
2. Instalación manual (desde URL)
3. Login como residente
4. Navegación entre tabs
5. Funcionalidades de cada pantalla
6. Offline básico (service worker)
7. Actualización de app (cache busting)

**✅ Decisión**: Confirmar disponibilidad de dispositivos antes de iniciar Fase 6.

---

### 7.2 Criterios de Aceptación

**Checklist de validación**:

**PWA**:
- [ ] Lighthouse PWA score ≥ 90
- [ ] Manifest válido (sin errores)
- [ ] Service worker registrado y funcionando
- [ ] Iconos correctos (192, 512, maskable)
- [ ] Splash screens iOS (si aplica)

**Instalación**:
- [ ] QR escaneable y redirige a `/install`
- [ ] Landing detecta OS correctamente
- [ ] Instalación Android funciona (Chrome)
- [ ] Instalación iOS funciona (Safari + instrucciones)
- [ ] App aparece en launcher con icono correcto

**Autenticación y RLS**:
- [ ] Login residente funciona
- [ ] Redirección a `/resident/dashboard` correcta
- [ ] RLS bloquea acceso a otros residentes
- [ ] Residente solo ve sus datos
- [ ] Admin puede ver todos los datos (verificación cruzada)

**Funcionalidades**:
- [ ] Dashboard muestra datos correctos
- [ ] Visitas se listan y filtran
- [ ] Autorizaciones permiten aprobar/rechazar
- [ ] Notificaciones se marcan como leídas
- [ ] Perfil se actualiza correctamente

**Performance**:
- [ ] Lighthouse Performance ≥ 80
- [ ] First Contentful Paint < 2s
- [ ] Time to Interactive < 3.5s

**✅ Decisión**: Usar checklist completo para validación final.

---

### 7.3 Fechas y Prioridades

**Cronograma sugerido** (basado en `PLAN-MOVIL-RESIDENTES.md`):

**Fase 1 - Configuración PWA Base** (Semana 1):
- Crear `manifest.json`
- Generar/verificar iconos
- Implementar service worker con `next-pwa`
- Configurar `next.config.ts`
- Validar Lighthouse PWA

**Fase 2 - Landing de Instalación** (Semana 1-2):
- Crear segmento `(install)`
- Implementar detección OS
- Instrucciones específicas por plataforma
- Generar QR dinámico
- Documentación PDF

**Fase 3 - Autenticación Dual** (Semana 2):
- Extender `AuthContext`
- Ajustar middleware
- Migración `usuario_id` a `residentes`
- Redirecciones por rol
- Pruebas de login

**Fase 4 - Interfaz Residente** (Semana 3-4):
- Dashboard con datos reales
- Pantalla de visitas
- Pantalla de autorizaciones
- Pantalla de notificaciones
- Pantalla de perfil

**Fase 5 - Funcionalidades Avanzadas** (Semana 5, opcional):
- Notificaciones push
- Captura QR con cámara
- Offline mejorado

**Fase 6 - QA, Seguridad y Despliegue** (Semana 6):
- Testing en dispositivos reales
- Auditoría de seguridad
- RLS completo
- Lighthouse final
- Preparar QR y comunicación

**✅ Decisión**: Priorizar Fases 1-3 para habilitar distribución temprana.

---

## 8. RESUMEN DE ACCIONES REQUERIDAS

### 8.1 Inmediatas (Antes de comenzar)

1. ✅ **Confirmar dominio de producción** para QR
2. ✅ **Verificar/crear iconos PWA** en `public/icons/`
3. ⚠️ **Crear `app/lib/mobile-theme.ts`** (o corregir import en `resident/layout.tsx`)
4. ⚠️ **Instalar `next-pwa`**: `npm install next-pwa`

### 8.2 Migraciones de Base de Datos

1. ⚠️ **Agregar `usuario_id` a `residentes`**:
```sql
ALTER TABLE residentes
ADD COLUMN IF NOT EXISTS usuario_id INT REFERENCES usuarios(id);
CREATE INDEX IF NOT EXISTS idx_residentes_usuario_id ON residentes(usuario_id);
```

2. ⚠️ **Crear tabla `autorizaciones_visitas`**:
```sql
CREATE TABLE IF NOT EXISTS autorizaciones_visitas (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  visita_id INT REFERENCES visitas(id),
  codigo_qr VARCHAR(100) UNIQUE,
  fecha_autorizacion TIMESTAMPTZ DEFAULT NOW(),
  fecha_expiracion TIMESTAMPTZ,
  estado VARCHAR(20) DEFAULT 'pendiente',
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

3. ⚠️ **Crear tabla `notificaciones_residentes`**:
```sql
CREATE TABLE IF NOT EXISTS notificaciones_residentes (
  id SERIAL PRIMARY KEY,
  residente_id INT REFERENCES residentes(id),
  tipo VARCHAR(50),
  titulo VARCHAR(200),
  mensaje TEXT,
  leido BOOLEAN DEFAULT FALSE,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

4. ⚠️ **Habilitar y configurar RLS** (después de migraciones)

### 8.3 Cambios de Código

1. ⚠️ **Extender `AuthContext`** para detectar rol residente
2. ⚠️ **Ajustar middleware** para redirecciones por rol
3. ⚠️ **Actualizar `app/api/auth/login/route.ts`** para incluir `redirect`
4. ⚠️ **Crear `app/(install)/page.tsx`** con landing de instalación
5. ⚠️ **Implementar contenido** de pantallas residente (actualmente son stubs)

---

## 9. ARCHIVOS Y RECURSOS EXISTENTES

### 9.1 Archivos Ya Implementados

- ✅ `app/resident/layout.tsx` - Layout con bottom navigation
- ✅ `app/resident/dashboard/page.tsx` - Stub (necesita contenido)
- ✅ `app/resident/visitas/page.tsx` - Stub (necesita contenido)
- ✅ `app/resident/autorizaciones/page.tsx` - Stub (necesita contenido)
- ✅ `app/resident/notificaciones/page.tsx` - Stub (necesita contenido)
- ✅ `app/resident/perfil/page.tsx` - Stub (necesita contenido)
- ✅ `public/icons/icon-192.png` - Icono PWA
- ✅ `public/icons/icon-512.png` - Icono PWA
- ✅ `app/lib/theme.ts` - Tema MUI base

### 9.2 Archivos a Crear

- ⚠️ `app/manifest.json` - Manifest PWA
- ⚠️ `app/service-worker.ts` - Service worker (o usar `next-pwa`)
- ⚠️ `app/lib/mobile-theme.ts` - Tema mobile (o corregir import)
- ⚠️ `app/(install)/layout.tsx` - Layout landing instalación
- ⚠️ `app/(install)/page.tsx` - Landing instalación
- ⚠️ `scripts/generate-qr.js` - Script generación QR
- ⚠️ `public/install-guide.pdf` - PDF guía (opcional)

---

## 10. PRÓXIMOS PASOS

### Paso 1: Preparación (1-2 días)
1. Confirmar dominio producción
2. Verificar/crear iconos PWA
3. Instalar `next-pwa`
4. Crear `mobile-theme.ts`

### Paso 2: Migraciones BD (1 día)
1. Ejecutar SQL de migraciones
2. Validar estructura
3. Crear datos de prueba

### Paso 3: PWA Base (2-3 días)
1. Crear `manifest.json`
2. Configurar `next-pwa` en `next.config.ts`
3. Validar Lighthouse

### Paso 4: Landing Instalación (2 días)
1. Crear segmento `(install)`
2. Implementar detección OS
3. Generar QR

### Paso 5: Autenticación Dual (2-3 días)
1. Extender AuthContext
2. Ajustar middleware
3. Implementar redirecciones

### Paso 6: UI Residentes (1-2 semanas)
1. Implementar contenido de cada pantalla
2. Integrar con API/Supabase
3. Pruebas funcionales

---

## 11. PREGUNTAS PENDIENTES

1. ⚠️ **¿Dominio de producción final?** (para QR)
2. ⚠️ **¿Tienes logo SVG/PNG de alta resolución?** (para generar iconos)
3. ⚠️ **¿Usas Supabase Auth o JWT personalizado para residentes?** (impacta RLS)
4. ⚠️ **¿Cuentas de prueba disponibles?** (admin + residente)
5. ⚠️ **¿Dispositivos de prueba disponibles?** (Android + iOS)

---

## 12. CONTACTO Y SOPORTE

**Documentación relacionada**:
- `docs/PLAN-MOVIL-RESIDENTES.md` - Plan original detallado
- `scripts/database/roles-recomendados.sql` - Roles y perfiles
- `database-docs/schema-diagram.mmd` - Esquema de BD

**Archivos de referencia**:
- `app/middleware.ts` - Middleware actual
- `app/context/AuthContext.tsx` - Contexto de autenticación
- `app/lib/supabase.ts` - Cliente Supabase

---

**✅ ESTADO GENERAL**: El proyecto tiene una base sólida. Las rutas residente ya existen como stubs, el layout está implementado, y el sistema de autenticación está funcional. Las tareas principales son: migraciones de BD, configuración PWA, implementación de contenido de pantallas, y ajustes de autenticación/RLS.

**🎯 PRÓXIMA ACCIÓN RECOMENDADA**: Comenzar con Paso 1 (Preparación) y confirmar las preguntas pendientes antes de avanzar con migraciones.











