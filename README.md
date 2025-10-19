# 🚀 Control de Acceso V2

Sistema de control de acceso migrado a Next.js 15 con Supabase, diseñado para gestionar usuarios, residentes, visitas y accesos con autenticación JWT personalizada.

## ✨ Características

- 🔐 **Autenticación JWT** personalizada con bcrypt
- 👥 **Gestión de Usuarios** con roles y perfiles
- 🏠 **Control de Residentes** y unidades
- 📅 **Sistema de Visitas** programadas y externas
- 📊 **Dashboard** con estadísticas en tiempo real
- 🔍 **Bitácora y Auditoría** completa
- 🎨 **Diseño Glassmorphism** moderno y elegante
- 📱 **Responsive** para todos los dispositivos

## 🛠️ Stack Tecnológico

- **Framework**: Next.js 15.5.4 (App Router)
- **Frontend**: React 19 + TypeScript
- **Estilos**: Tailwind CSS 4.x
- **Backend**: Next.js API Routes
- **Base de Datos**: Supabase (PostgreSQL)
- **Autenticación**: JWT + bcryptjs
- **Deployment**: Vercel

## 📋 Requisitos Previos

- Node.js 18+ instalado
- Cuenta en Supabase
- npm o yarn

## 🚀 Instalación

### 1. Clonar el repositorio

```bash
git clone <tu-repositorio>
cd controlacceso-v2
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar Supabase

1. Crear un proyecto en [Supabase](https://supabase.com)
2. Ir a **SQL Editor**
3. Ejecutar el archivo `database-migration.sql`
4. Obtener credenciales en **Project Settings → API**

### 4. Configurar variables de entorno

Crear archivo `.env.local` en la raíz:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_aqui
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key_aqui

# JWT
JWT_SECRET=genera_un_secreto_aleatorio_seguro_aqui
JWT_EXPIRES_IN=24h

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 5. Ejecutar en desarrollo

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000)

### 6. Credenciales por defecto

- **Usuario**: `admin`
- **Contraseña**: `Admin123!`

## 📁 Estructura del Proyecto

```
controlacceso-v2/
├── app/
│   ├── (auth)/                    # Rutas protegidas
│   │   ├── dashboard/             # Dashboard principal
│   │   ├── usuarios/              # Gestión de usuarios
│   │   ├── residentes/            # Gestión de residentes
│   │   ├── visitas/               # Gestión de visitas
│   │   ├── bitacora/              # Logs del sistema
│   │   ├── enrolamiento/          # Registro biométrico
│   │   └── layout.tsx             # Layout autenticado
│   │
│   ├── (public)/                  # Rutas públicas
│   │   └── login/                 # Página de login
│   │
│   ├── api/                       # API Routes
│   │   ├── auth/                  # Autenticación
│   │   ├── users/                 # CRUD usuarios
│   │   ├── residentes/            # CRUD residentes
│   │   ├── visitas/               # CRUD visitas
│   │   ├── entregas-servicios/    # Entregas y servicios
│   │   ├── bitacora/              # Logs y eventos
│   │   ├── enrolamiento/          # Biométricos
│   │   ├── access/                # Control de accesos
│   │   ├── roles/                 # Catálogo roles
│   │   └── perfiles/              # Catálogo perfiles
│   │
│   ├── components/                # Componentes React
│   │   └── layout/
│   │       ├── Navbar.tsx         # Barra superior
│   │       └── Sidebar.tsx        # Menú lateral
│   │
│   ├── lib/                       # Utilidades
│   │   ├── supabase.ts            # Cliente Supabase
│   │   ├── auth.ts                # Funciones JWT/bcrypt
│   │   ├── api-client.ts          # Cliente API
│   │   ├── utils.ts               # Utilidades generales
│   │   └── db.ts                  # Database helpers
│   │
│   ├── types/                     # Tipos TypeScript
│   │   ├── database.ts            # Tipos de BD
│   │   └── user.ts                # Tipos de usuario
│   │
│   ├── middleware.ts              # Middleware autenticación
│   └── globals.css                # Estilos globales
│
├── database-migration.sql         # Schema de la BD
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── vercel.json                    # Config deployment
```

## 🔌 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/logout` - Cerrar sesión
- `GET /api/auth/verify` - Verificar token

### Usuarios
- `GET /api/users` - Listar usuarios (con filtros y paginación)
- `POST /api/users` - Crear usuario
- `GET /api/users/[id]` - Obtener usuario
- `PUT /api/users/[id]` - Actualizar usuario
- `DELETE /api/users/[id]` - Eliminar usuario (soft delete)
- `PATCH /api/users/[id]/status` - Cambiar estado

### Catálogos
- `GET /api/roles` - Listar roles
- `GET /api/perfiles` - Listar perfiles

### Residentes
- `GET /api/residentes` - Listar residentes
- `POST /api/residentes` - Crear residente
- `GET /api/residentes/[id]` - Obtener residente
- `PUT /api/residentes/[id]` - Actualizar residente
- `DELETE /api/residentes/[id]` - Eliminar residente

### Visitas
- `GET /api/visitas` - Listar visitas programadas
- `POST /api/visitas` - Crear visita
- `GET /api/visitas/[id]` - Obtener visita
- `PUT /api/visitas/[id]` - Actualizar visita
- `DELETE /api/visitas/[id]` - Cancelar visita

### Entregas y Servicios
- `GET /api/entregas-servicios` - Listar entregas y servicios
- `POST /api/entregas-servicios` - Registrar entrega/servicio
- `GET /api/entregas-servicios/[id]` - Obtener entrega/servicio
- `PUT /api/entregas-servicios/[id]` - Actualizar entrega/servicio

### Sistema
- `GET /api/bitacora` - Obtener logs del sistema
- `GET /api/bitacora?type=estadisticas` - Obtener estadísticas
- `GET /api/enrolamiento` - Listar enrolamientos
- `POST /api/enrolamiento` - Crear enrolamiento
- `GET /api/access` - Listar accesos
- `POST /api/access` - Registrar acceso

## 🏗️ Scripts Disponibles

```bash
# Desarrollo
npm run dev          # Servidor de desarrollo

# Producción
npm run build        # Build de producción
npm start            # Ejecutar build

# Utilidades
npm run lint         # Linter
npm run type-check   # Verificar tipos TypeScript
```

## 🚀 Deployment en Vercel

### Opción 1: Deploy desde Git

1. Push del código a GitHub/GitLab/Bitbucket
2. Importar proyecto en [Vercel](https://vercel.com)
3. Configurar variables de entorno
4. Deploy automático

### Opción 2: Deploy con CLI

```bash
# Instalar Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### Variables de Entorno en Vercel

Configurar en **Project Settings → Environment Variables**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`

## 🗄️ Base de Datos

### Tablas Principales

- **usuarios** - Usuarios del sistema
- **roles** - Roles de usuario (Admin, Usuario, Guardia)
- **perfiles** - Perfiles de acceso
- **residentes** - Residentes del complejo
- **visitas** - Visitas programadas
- **visitas_externas** - Visitas no programadas
- **logs_acceso** - Registro de accesos
- **bitacora** - Eventos del sistema
- **auditoria** - Auditoría completa
- **enrolamientos** - Datos biométricos

### Funciones Útiles

- `get_user_permissions(user_id)` - Obtener permisos de usuario
- `check_user_access(user_id, area_id)` - Verificar acceso
- `get_users_by_role_stats()` - Estadísticas de usuarios

## 🎨 Diseño Glassmorphism

El diseño utiliza el efecto glassmorphism con Tailwind:

```tsx
// Ejemplo de uso
<div className="glass-card">
  <h2>Contenido</h2>
</div>
```

Clases disponibles:
- `.glass` - Efecto base
- `.glass-card` - Card con padding
- `.glass-button` - Botón glassmorphism

## 🔒 Seguridad

- ✅ Contraseñas hasheadas con bcrypt (10 rounds)
- ✅ Tokens JWT con expiración
- ✅ Middleware de autenticación
- ✅ Validación de inputs
- ✅ Soft delete para datos sensibles
- ✅ Auditoría completa de acciones
- ⚠️ TODO: Implementar rate limiting
- ⚠️ TODO: Configurar RLS en Supabase

## 📝 Notas de Desarrollo

### TypeScript Configuration

Actualmente el proyecto usa `strict: false` para facilitar desarrollo. Para producción se recomienda:

```json
{
  "compilerOptions": {
    "strict": true,
    "strictNullChecks": true
  }
}
```

### Tipos de Supabase

Generar tipos automáticamente:

```bash
npx supabase gen types typescript \
  --project-id "tu-proyecto-id" \
  --schema public > app/types/supabase.ts
```

## 🐛 Troubleshooting

### Error: "supabaseUrl is required"
**Solución**: Verificar que `.env.local` exista y tenga las credenciales correctas.

### Error de autenticación
**Solución**: Verificar que `JWT_SECRET` esté configurado y sea el mismo en todos los ambientes.

### Error de build
**Solución**: Eliminar `.next` y `node_modules`, reinstalar:
```bash
rm -rf .next node_modules
npm install
npm run build
```

## 📚 Documentación Adicional

- [`MIGRATION_LOG.md`](./MIGRATION_LOG.md) - Log detallado de migración
- [`BUILD_SUCCESS.md`](./BUILD_SUCCESS.md) - Información del build
- [`DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md) - Guía de deployment
- [`database-migration.sql`](./database-migration.sql) - Schema con comentarios

## 🤝 Contribuir

1. Fork del proyecto
2. Crear rama de feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto es privado y confidencial.

## 👥 Equipo

- **Desarrollo Original**: Control de Acceso V1 (React + Express)
- **Migración V2**: Sistema migrado a Next.js 15
- **Fecha**: Octubre 2025

---

## ⚡ Quick Start

```bash
# 1. Instalar
npm install

# 2. Configurar .env.local con credenciales de Supabase

# 3. Ejecutar migration SQL en Supabase

# 4. Iniciar
npm run dev

# 5. Login
Usuario: admin
Password: Admin123!
```

---

**¿Preguntas?** Revisa la documentación en `/docs` o contacta al equipo de desarrollo.
