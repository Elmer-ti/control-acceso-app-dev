# ver-estado.ps1
# Script para ver el estado de la aplicación ControlAcceso

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Estado de ControlAcceso" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Verificar Docker
try {
    docker ps | Out-Null
    Write-Host "✓ Docker está corriendo`n" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker no está corriendo" -ForegroundColor Red
    Write-Host "Inicia Docker Desktop primero`n" -ForegroundColor Yellow
    Read-Host "Presiona Enter para salir"
    exit 1
}

# Estado de los contenedores
Write-Host "Estado de los servicios:" -ForegroundColor Yellow
Write-Host "------------------------" -ForegroundColor Gray
docker-compose -f docker-compose-windows.yml ps

# Verificar conectividad
Write-Host "`nVerificando conectividad:" -ForegroundColor Yellow
Write-Host "------------------------" -ForegroundColor Gray

# Backend
Write-Host -NoNewline "Backend (puerto 3001): " -ForegroundColor White
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ Funcionando" -ForegroundColor Green
    } else {
        Write-Host "⚠ Responde pero con errores" -ForegroundColor Yellow
    }
} catch {
    Write-Host "✗ No responde" -ForegroundColor Red
}

# Frontend
Write-Host -NoNewline "Frontend (puerto 3000): " -ForegroundColor White
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Host "✓ Funcionando" -ForegroundColor Green
    } else {
        Write-Host "⚠ Responde pero con errores" -ForegroundColor Yellow
    }
} catch {
    Write-Host "✗ No responde" -ForegroundColor Red
}

# Base de datos
Write-Host -NoNewline "Base de Datos (puerto 5432): " -ForegroundColor White
try {
    $dbTest = docker exec controlacceso-db pg_isready -U postgres 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Funcionando" -ForegroundColor Green
    } else {
        Write-Host "✗ No responde" -ForegroundColor Red
    }
} catch {
    Write-Host "✗ No responde" -ForegroundColor Red
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Accesos" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "Backend API: http://localhost:3001" -ForegroundColor White
Write-Host "Credenciales: admin / admin123`n" -ForegroundColor Yellow

# Opciones
Write-Host "Opciones:" -ForegroundColor Yellow
Write-Host "  [1] Ver logs en tiempo real" -ForegroundColor White
Write-Host "  [2] Abrir aplicación en navegador" -ForegroundColor White
Write-Host "  [3] Reiniciar servicios" -ForegroundColor White
Write-Host "  [0] Salir`n" -ForegroundColor White

$opcion = Read-Host "Selecciona una opción"

switch ($opcion) {
    "1" {
        Write-Host "`nMostrando logs (Ctrl+C para salir)..." -ForegroundColor Cyan
        docker-compose -f docker-compose-windows.yml logs -f
    }
    "2" {
        Write-Host "`nAbriendo navegador..." -ForegroundColor Cyan
        Start-Process "http://localhost:3000"
    }
    "3" {
        Write-Host "`nReiniciando servicios..." -ForegroundColor Cyan
        docker-compose -f docker-compose-windows.yml restart
        Write-Host "✓ Servicios reiniciados`n" -ForegroundColor Green
    }
    "0" {
        Write-Host "`n¡Hasta luego!`n" -ForegroundColor Cyan
        exit 0
    }
    default {
        Write-Host "`n¡Hasta luego!`n" -ForegroundColor Cyan
    }
}


