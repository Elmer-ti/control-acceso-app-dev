# 🧹 PLAN DE LIMPIEZA DEL PROYECTO

## Situación Actual

El proyecto tiene versiones antiguas y nuevas mezcladas:

| Carpeta | Tamaño | Descripción | Acción |
|---------|--------|-------------|--------|
| `controlacceso-v2/` | 381 MB | ✅ **Nueva versión migrada** | **MANTENER** |
| `backend/` | 45 MB | ❌ Express + Sequelize antiguo | Mover a respaldo |
| `frontend/` | 530 MB | ❌ React 18 + Material-UI antiguo | Mover a respaldo |
| `database/` | 2 MB | ❌ Scripts PostgreSQL locales | Mover a respaldo |
| `data/` | 110 MB | ❌ Datos PostgreSQL locales | Eliminar o mover |
| `node_modules/` | 0.08 MB | ❌ Dependencias raíz | Eliminar |

**Total a limpiar**: ~688 MB

---

## 🎯 Opción Recomendada: Reorganización Completa

### PASO 1: Crear carpeta de respaldo

```powershell
# Crear carpeta para versión antigua
New-Item -ItemType Directory -Path "version-anterior" -Force

# Mover carpetas antiguas
Move-Item -Path "backend" -Destination "version-anterior\"
Move-Item -Path "frontend" -Destination "version-anterior\"
Move-Item -Path "database" -Destination "version-anterior\"
Move-Item -Path "docs" -Destination "version-anterior\"
Move-Item -Path "scripts" -Destination "version-anterior\"
Move-Item -Path "nginx" -Destination "version-anterior\"
```

### PASO 2: Limpiar archivos de configuración antiguos

```powershell
# Mover archivos antiguos de config
Move-Item -Path "docker-compose*.yml" -Destination "version-anterior\"
Move-Item -Path "*.ps1" -Destination "version-anterior\" -ErrorAction SilentlyContinue
Move-Item -Path "*.sh" -Destination "version-anterior\" -ErrorAction SilentlyContinue
Move-Item -Path "railway.toml" -Destination "version-anterior\"
Move-Item -Path "Procfile" -Destination "version-anterior\" -ErrorAction SilentlyContinue
```

### PASO 3: Eliminar archivos temporales

```powershell
# Eliminar datos de PostgreSQL local (ya no se usan)
Remove-Item -Path "data" -Recurse -Force

# Eliminar node_modules de la raíz (ya no se usan)
Remove-Item -Path "node_modules" -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path "package-lock.json" -ErrorAction SilentlyContinue
```

### PASO 4: Mover controlacceso-v2 al nivel raíz

```powershell
# Mover todo el contenido de controlacceso-v2 a la raíz
Get-ChildItem -Path "controlacceso-v2\*" | Move-Item -Destination "." -Force

# Eliminar carpeta vacía
Remove-Item -Path "controlacceso-v2" -Force
```

---

## 📁 Estructura Final Deseada

```
ControlAcceso-main/
├── app/                          # Código Next.js
├── public/                       # Assets estáticos
├── node_modules/                 # Dependencias Next.js
├── package.json                  # Dependencias del proyecto
├── next.config.ts                # Config Next.js
├── tailwind.config.ts            # Config Tailwind
├── tsconfig.json                 # Config TypeScript
├── database-migration.sql        # Schema para Supabase
├── README.md                     # Documentación principal
├── MIGRATION_LOG.md              # Log de migración
├── BUILD_SUCCESS.md              # Confirmación de build
├── DEPLOYMENT_GUIDE.md           # Guía de deployment
├── INICIO_RAPIDO.md              # Quick start
├── .env.local                    # Variables de entorno
├── .gitignore                    # Git ignore
└── version-anterior/             # Backup de versión antigua
    ├── backend/
    ├── frontend/
    ├── database/
    └── ...
```

---

## 🚀 Script Completo de Limpieza

Guarda este script como `limpiar-proyecto.ps1`:

```powershell
# Script de limpieza completa
Write-Host "Iniciando limpieza del proyecto..." -ForegroundColor Cyan

# 1. Crear respaldo
Write-Host "`n[1/5] Creando carpeta de respaldo..." -ForegroundColor Yellow
New-Item -ItemType Directory -Path "version-anterior" -Force | Out-Null

# 2. Mover carpetas antiguas
Write-Host "[2/5] Moviendo carpetas antiguas..." -ForegroundColor Yellow
$carpetasAMover = @("backend", "frontend", "database", "docs", "scripts", "nginx", ".github")
foreach ($carpeta in $carpetasAMover) {
    if (Test-Path $carpeta) {
        Move-Item -Path $carpeta -Destination "version-anterior\" -Force
        Write-Host "  Movido: $carpeta" -ForegroundColor Gray
    }
}

# 3. Mover archivos de config antiguos
Write-Host "[3/5] Moviendo archivos de configuracion antiguos..." -ForegroundColor Yellow
$archivosAMover = @(
    "docker-compose*.yml",
    "*.ps1",
    "railway.toml",
    "DOCKER_SETUP.md",
    "DEPLOY_GUIDE.md",
    "GUIA_USO_DIARIO.md",
    "README_LOCAL.md",
    "DIAGRAMA_ARQUITECTURA.md",
    "SOLUCION_WORKFLOW_SIMPLE.md",
    "VERSION",
    "env.example",
    "env.production.example"
)
foreach ($patron in $archivosAMover) {
    Get-ChildItem -Path $patron -ErrorAction SilentlyContinue | 
        Move-Item -Destination "version-anterior\" -Force -ErrorAction SilentlyContinue
}

# 4. Eliminar temporales
Write-Host "[4/5] Eliminando archivos temporales..." -ForegroundColor Yellow
if (Test-Path "data") {
    Remove-Item -Path "data" -Recurse -Force
    Write-Host "  Eliminado: data/ (110 MB)" -ForegroundColor Gray
}
if (Test-Path "node_modules") {
    Remove-Item -Path "node_modules" -Recurse -Force
    Write-Host "  Eliminado: node_modules/ raiz" -ForegroundColor Gray
}
Remove-Item -Path "package-lock.json" -ErrorAction SilentlyContinue
Remove-Item -Path "package.json" -ErrorAction SilentlyContinue

# 5. Reorganizar controlacceso-v2
Write-Host "[5/5] Reorganizando estructura..." -ForegroundColor Yellow
if (Test-Path "controlacceso-v2") {
    Get-ChildItem -Path "controlacceso-v2\*" | Move-Item -Destination "." -Force
    Remove-Item -Path "controlacceso-v2" -Force
    Write-Host "  Contenido de controlacceso-v2 movido a la raiz" -ForegroundColor Gray
}

Write-Host "`nLimpieza completada!" -ForegroundColor Green
Write-Host "Espacio liberado: ~688 MB" -ForegroundColor Magenta
Write-Host "`nVersion anterior guardada en: version-anterior/" -ForegroundColor Cyan
```

---

## ⚠️ IMPORTANTE ANTES DE LIMPIAR

### 1. Verificar que controlacceso-v2 funciona

```powershell
cd controlacceso-v2
npm run build
```

Si el build es exitoso ✅, procede con la limpieza.

### 2. Hacer commit de Git (si usas control de versiones)

```bash
git add .
git commit -m "Respaldo antes de limpieza - migracion completada"
```

### 3. Crear backup manual (opcional)

```powershell
# Comprimir proyecto completo antes de limpiar
Compress-Archive -Path "C:\Users\escob\OneDrive\Desktop\ControlAcceso-main" `
                 -DestinationPath "C:\Users\escob\OneDrive\Desktop\ControlAcceso-backup-$(Get-Date -Format 'yyyyMMdd').zip"
```

---

## 🔄 Alternativa: Crear proyecto limpio desde cero

Si prefieres empezar completamente limpio:

```powershell
# 1. Crear nueva carpeta
New-Item -ItemType Directory -Path "C:\Users\escob\OneDrive\Desktop\ControlAcceso" -Force

# 2. Copiar solo controlacceso-v2
Copy-Item -Path "controlacceso-v2\*" -Destination "C:\Users\escob\OneDrive\Desktop\ControlAcceso\" -Recurse -Force

# 3. Trabajar en la nueva ubicación
cd C:\Users\escob\OneDrive\Desktop\ControlAcceso
```

---

## 📊 Comparación de Opciones

| Opción | Ventajas | Desventajas |
|--------|----------|-------------|
| **Reorganización** | Mantiene historial, backup local | Carpeta `version-anterior` ocupa espacio |
| **Proyecto limpio** | Más limpio, sin archivos antiguos | Pierdes fácil acceso a versión anterior |

---

## ✅ Después de Limpiar

1. Verificar que todo funciona:
```powershell
npm install
npm run dev
```

2. Actualizar `.gitignore` si es necesario:
```
version-anterior/
.env.local
node_modules/
.next/
```

3. Hacer nuevo commit:
```bash
git add .
git commit -m "Limpieza completada - solo version Next.js"
```

---

**¿Listo para limpiar?** 

Opción recomendada: Ejecuta el script completo `limpiar-proyecto.ps1`

