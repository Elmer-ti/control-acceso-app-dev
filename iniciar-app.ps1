# iniciar-app.ps1
# Script para iniciar la aplicación ControlAcceso

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Iniciando ControlAcceso..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Verificar Docker
Write-Host "Verificando Docker..." -ForegroundColor Yellow
try {
    docker ps | Out-Null
    Write-Host "✓ Docker está corriendo`n" -ForegroundColor Green
} catch {
    Write-Host "✗ Docker no está corriendo" -ForegroundColor Red
    Write-Host "Por favor, inicia Docker Desktop primero`n" -ForegroundColor Yellow
    Read-Host "Presiona Enter para salir"
    exit 1
}

# Iniciar servicios
Write-Host "Iniciando servicios..." -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml up -d

if ($LASTEXITCODE -ne 0) {
    Write-Host "`n✗ Error al iniciar los servicios" -ForegroundColor Red
    Read-Host "Presiona Enter para salir"
    exit 1
}

# Esperar a que los servicios estén listos
Write-Host "`nEsperando a que los servicios estén listos..." -ForegroundColor Yellow
for ($i = 1; $i -le 15; $i++) {
    Write-Progress -Activity "Iniciando servicios" -Status "Espera $i/15 segundos" -PercentComplete (($i/15)*100)
    Start-Sleep -Seconds 1
}
Write-Progress -Activity "Iniciando servicios" -Completed

# Verificar estado
Write-Host "`nEstado de los servicios:" -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml ps

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "  ¡Aplicación Lista!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "`nAccede a la aplicación en:" -ForegroundColor Yellow
Write-Host "  http://localhost:3000" -ForegroundColor Cyan
Write-Host "`nCredenciales:" -ForegroundColor Yellow
Write-Host "  Usuario: admin" -ForegroundColor White
Write-Host "  Contraseña: admin123`n" -ForegroundColor White

# Preguntar si desea abrir el navegador
$abrir = Read-Host "¿Deseas abrir el navegador? (S/n)"
if ($abrir -ne "n" -and $abrir -ne "N") {
    Write-Host "Abriendo navegador..." -ForegroundColor Cyan
    Start-Process "http://localhost:3000"
}

Write-Host "`n¡Listo para usar! 🚀`n" -ForegroundColor Green


