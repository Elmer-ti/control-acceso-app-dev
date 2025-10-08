# verificar-estado.ps1
# Script para verificar el estado del despliegue

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Verificando Estado de ControlAcceso" -ForegroundColor Cyan
Write-Host "========================================`n" -ForegroundColor Cyan

# Verificar contenedores
Write-Host "1. Estado de los contenedores:" -ForegroundColor Yellow
docker-compose -f docker-compose-windows.yml ps 2>&1

Write-Host "`n2. Verificando conectividad del Backend:" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3001/health" -UseBasicParsing -TimeoutSec 3 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✓ Backend respondiendo correctamente (Status: 200)" -ForegroundColor Green
    } else {
        Write-Host "   ! Backend responde con status: $($response.StatusCode)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ✗ Backend no responde" -ForegroundColor Red
    Write-Host "   Puede que aún esté iniciando..." -ForegroundColor Yellow
}

Write-Host "`n3. Verificando conectividad del Frontend:" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 3 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        Write-Host "   ✓ Frontend respondiendo correctamente (Status: 200)" -ForegroundColor Green
    } else {
        Write-Host "   ! Frontend responde con status: $($response.StatusCode)" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ✗ Frontend no responde" -ForegroundColor Red
}

Write-Host "`n4. Últimos logs del Backend:" -ForegroundColor Yellow
docker logs controlacceso-backend --tail 10 2>&1

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "  Información de Acceso" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "`nSi todo está funcionando, accede a:" -ForegroundColor Green
Write-Host "  • Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "  • Backend API: http://localhost:3001" -ForegroundColor Cyan
Write-Host "`nCredenciales:" -ForegroundColor Yellow
Write-Host "  • Usuario: admin" -ForegroundColor White
Write-Host "  • Contraseña: admin123`n" -ForegroundColor White


