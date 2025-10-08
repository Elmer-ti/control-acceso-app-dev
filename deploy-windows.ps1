# deploy-windows.ps1
# Script de despliegue para Windows del sistema ControlAcceso

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ControlAcceso - Despliegue Windows" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar si Docker está instalado
Write-Host "1. Verificando Docker..." -ForegroundColor Yellow
try {
    $dockerVersion = docker --version
    Write-Host "   ✓ Docker instalado: $dockerVersion" -ForegroundColor Green
} catch {
    Write-Host "   ✗ Docker no está instalado o no está en el PATH" -ForegroundColor Red
    Write-Host "   Por favor, instala Docker Desktop desde: https://www.docker.com/products/docker-desktop" -ForegroundColor Red
    exit 1
}

# Verificar si Docker está corriendo
Write-Host ""
Write-Host "2. Verificando si Docker está corriendo..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "   ✓ Docker está corriendo" -ForegroundColor Green
} catch {
    Write-Host "   ✗ Docker no está corriendo" -ForegroundColor Red
    Write-Host "   Por favor, inicia Docker Desktop" -ForegroundColor Red
    exit 1
}

# Verificar si existe el archivo .env
Write-Host ""
Write-Host "3. Verificando archivo de configuración..." -ForegroundColor Yellow
if (Test-Path ".env") {
    Write-Host "   ✓ Archivo .env encontrado" -ForegroundColor Green
} else {
    Write-Host "   ! Archivo .env no encontrado, creando desde env.example..." -ForegroundColor Yellow
    if (Test-Path "env.example") {
        Copy-Item "env.example" ".env"
        Write-Host "   ✓ Archivo .env creado" -ForegroundColor Green
    } else {
        Write-Host "   ✗ No se encontró env.example" -ForegroundColor Red
        exit 1
    }
}

# Detener contenedores existentes
Write-Host ""
Write-Host "4. Deteniendo contenedores existentes..." -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml down 2>$null
Write-Host "   ✓ Contenedores detenidos" -ForegroundColor Green

# Limpiar volúmenes anteriores (opcional)
Write-Host ""
$cleanVolumes = Read-Host "¿Deseas limpiar datos anteriores? (s/N)"
if ($cleanVolumes -eq "s" -or $cleanVolumes -eq "S") {
    Write-Host "   Limpiando volúmenes..." -ForegroundColor Yellow
    docker-compose -f docker-compose-windows.yml down -v 2>$null
    Write-Host "   ✓ Volúmenes limpiados" -ForegroundColor Green
}

# Construir imágenes
Write-Host ""
Write-Host "5. Construyendo imágenes Docker..." -ForegroundColor Yellow
Write-Host "   (Esto puede tardar varios minutos la primera vez)" -ForegroundColor Cyan
docker-compose -f docker-compose-windows.yml build --no-cache

if ($LASTEXITCODE -ne 0) {
    Write-Host "   ✗ Error al construir las imágenes" -ForegroundColor Red
    exit 1
}
Write-Host "   ✓ Imágenes construidas exitosamente" -ForegroundColor Green

# Iniciar servicios
Write-Host ""
Write-Host "6. Iniciando servicios..." -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "   ✗ Error al iniciar los servicios" -ForegroundColor Red
    exit 1
}
Write-Host "   ✓ Servicios iniciados" -ForegroundColor Green

# Esperar a que los servicios estén listos
Write-Host ""
Write-Host "7. Esperando a que los servicios estén listos..." -ForegroundColor Yellow
Write-Host "   (Esto puede tardar 30-60 segundos)" -ForegroundColor Cyan

Start-Sleep -Seconds 10

for ($i = 1; $i -le 12; $i++) {
    Write-Host "   Intento $i/12..." -ForegroundColor Cyan
    
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3001/health" -TimeoutSec 2 -UseBasicParsing 2>$null
        if ($response.StatusCode -eq 200) {
            Write-Host "   ✓ Backend está listo" -ForegroundColor Green
            break
        }
    } catch {
        if ($i -eq 12) {
            Write-Host "   ! Backend tardó más de lo esperado" -ForegroundColor Yellow
        }
    }
    
    Start-Sleep -Seconds 5
}

# Verificar estado de los contenedores
Write-Host ""
Write-Host "8. Verificando estado de los contenedores..." -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml ps

# Resumen final
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  ¡Despliegue Completado!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Accede a la aplicación en:" -ForegroundColor Yellow
Write-Host "  • Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  • Backend API: http://localhost:3001" -ForegroundColor Cyan
Write-Host "  • Base de Datos: localhost:5432" -ForegroundColor Cyan
Write-Host ""
Write-Host "Credenciales por defecto:" -ForegroundColor Yellow
Write-Host "  • Usuario: admin" -ForegroundColor Cyan
Write-Host "  • Contraseña: admin123" -ForegroundColor Cyan
Write-Host ""
Write-Host "Comandos útiles:" -ForegroundColor Yellow
Write-Host "  • Ver logs: docker-compose -f docker-compose-windows.yml logs -f" -ForegroundColor Cyan
Write-Host "  • Detener: docker-compose -f docker-compose-windows.yml down" -ForegroundColor Cyan
Write-Host "  • Reiniciar: docker-compose -f docker-compose-windows.yml restart" -ForegroundColor Cyan
Write-Host ""


