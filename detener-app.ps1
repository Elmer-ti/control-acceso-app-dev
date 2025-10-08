# detener-app.ps1
# Script para detener la aplicación ControlAcceso

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Deteniendo ControlAcceso..." -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Verificar Docker
try {
    docker ps | Out-Null
} catch {
    Write-Host "✗ Docker no está corriendo" -ForegroundColor Red
    Write-Host "Los servicios probablemente ya están detenidos`n" -ForegroundColor Yellow
    Read-Host "Presiona Enter para salir"
    exit 0
}

# Mostrar servicios actuales
Write-Host "Servicios actuales:" -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml ps

# Preguntar confirmación
Write-Host "`n¿Deseas detener la aplicación? (S/n)" -ForegroundColor Yellow
$confirmar = Read-Host
if ($confirmar -eq "n" -or $confirmar -eq "N") {
    Write-Host "Operación cancelada`n" -ForegroundColor Yellow
    exit 0
}

# Detener servicios
Write-Host "`nDeteniendo servicios..." -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml down

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n========================================" -ForegroundColor Green
    Write-Host "  ¡Aplicación Detenida!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "`n✓ Todos los servicios han sido detenidos" -ForegroundColor Green
    Write-Host "✓ Los datos han sido guardados" -ForegroundColor Green
    Write-Host "✓ Puedes cerrar esta ventana`n" -ForegroundColor Green
    
    Write-Host "Para volver a iniciar la aplicación, ejecuta:" -ForegroundColor Yellow
    Write-Host "  .\iniciar-app.ps1`n" -ForegroundColor Cyan
} else {
    Write-Host "`n✗ Error al detener los servicios" -ForegroundColor Red
    Write-Host "Intenta ejecutar manualmente:" -ForegroundColor Yellow
    Write-Host "  docker-compose -f docker-compose-windows.yml down`n" -ForegroundColor Cyan
}

Read-Host "Presiona Enter para salir"


