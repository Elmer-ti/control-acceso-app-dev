/**
 * Script para probar la conexión del dashboard con visitas
 * Ejecutar en la consola del navegador
 */

// Función para hacer peticiones HTTP
async function apiRequest(endpoint, options = {}) {
  const url = `http://localhost:3000${endpoint}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  try {
    const response = await fetch(url, { ...defaultOptions, ...options });
    const data = await response.json();
    
    console.log(`📡 ${options.method || 'GET'} ${endpoint}:`, {
      status: response.status,
      success: response.ok,
      data: data
    });
    
    return { response, data };
  } catch (error) {
    console.error(`❌ Error en ${endpoint}:`, error);
    return { error: error.message };
  }
}

// Función para probar las estadísticas del dashboard
async function testDashboardStats() {
  console.log('🧪 Probando estadísticas del dashboard...');
  
  const { response, data, error } = await apiRequest('/api/dashboard/stats');
  
  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok && data.success) {
    console.log('✅ Estadísticas obtenidas:', data.data);
    return data.data;
  } else {
    console.error('❌ Error en las estadísticas:', data);
    return null;
  }
}

// Función para verificar las visitas de hoy
async function testVisitasHoy() {
  console.log('🧪 Probando visitas de hoy...');
  
  const hoy = new Date();
  const startDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).toISOString();
  const endDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1).toISOString();
  
  console.log('📅 Rango de fechas:', { startDate, endDate });
  
  const { response, data, error } = await apiRequest(`/api/visitas?fecha_hoy=true`);
  
  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok && data.success) {
    console.log('✅ Visitas de hoy:', data.data);
    console.log(`📊 Total de visitas hoy: ${data.data.length}`);
    return data.data;
  } else {
    console.error('❌ Error en visitas de hoy:', data);
    return null;
  }
}

// Función para verificar las visitas activas
async function testVisitasActivas() {
  console.log('🧪 Probando visitas activas...');
  
  const { response, data, error } = await apiRequest('/api/visitas?estado=activa');
  
  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok && data.success) {
    console.log('✅ Visitas activas:', data.data);
    console.log(`📊 Total de visitas activas: ${data.data.length}`);
    return data.data;
  } else {
    console.error('❌ Error en visitas activas:', data);
    return null;
  }
}

// Función para crear una visita de prueba
async function crearVisitaPrueba() {
  console.log('🧪 Creando visita de prueba...');
  
  const visitaData = {
    residente_id: 1,
    nombre_visitante: 'Test Dashboard',
    apellido_paterno: 'Usuario',
    apellido_materno: 'Prueba',
    documento_visitante: 'TEST123456',
    tipo_documento: 'RUN',
    fecha_visita: new Date().toISOString().split('T')[0],
    estado: 'activa',
    observaciones: 'Visita de prueba para dashboard',
    departamento_visita: 'Test',
    ingreso_vehiculo: false
  };

  const { response, data, error } = await apiRequest('/api/visitas', {
    method: 'POST',
    body: JSON.stringify(visitaData)
  });

  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok && data.success) {
    console.log('✅ Visita de prueba creada:', data.data);
    return data.data;
  } else {
    console.error('❌ Error al crear visita de prueba:', data);
    return null;
  }
}

// Función principal de diagnóstico
async function diagnosticarDashboard() {
  console.log('🔍 Iniciando diagnóstico del dashboard...\n');
  
  // 1. Probar estadísticas del dashboard
  console.log('1️⃣ Probando estadísticas del dashboard...');
  const stats = await testDashboardStats();
  
  if (!stats) {
    console.error('❌ No se pudieron obtener las estadísticas');
    return;
  }
  
  // 2. Probar visitas de hoy
  console.log('\n2️⃣ Probando visitas de hoy...');
  const visitasHoy = await testVisitasHoy();
  
  // 3. Probar visitas activas
  console.log('\n3️⃣ Probando visitas activas...');
  const visitasActivas = await testVisitasActivas();
  
  // 4. Crear visita de prueba
  console.log('\n4️⃣ Creando visita de prueba...');
  const visitaCreada = await crearVisitaPrueba();
  
  if (visitaCreada) {
    // 5. Verificar que se actualiza el dashboard
    console.log('\n5️⃣ Verificando actualización del dashboard...');
    const statsActualizadas = await testDashboardStats();
    
    if (statsActualizadas) {
      console.log('📊 Comparación de estadísticas:');
      console.log('Antes:', stats);
      console.log('Después:', statsActualizadas);
      
      if (statsActualizadas.visitasHoy > stats.visitasHoy) {
        console.log('✅ Dashboard se actualizó correctamente');
      } else {
        console.log('⚠️ Dashboard no se actualizó');
      }
    }
  }
}

// Exportar funciones
window.diagnosticarDashboard = diagnosticarDashboard;
window.testDashboardStats = testDashboardStats;
window.testVisitasHoy = testVisitasHoy;
window.testVisitasActivas = testVisitasActivas;
window.crearVisitaPrueba = crearVisitaPrueba;

console.log('🔧 Funciones de diagnóstico disponibles:');
console.log('- diagnosticarDashboard() - Diagnóstico completo');
console.log('- testDashboardStats() - Probar estadísticas');
console.log('- testVisitasHoy() - Probar visitas de hoy');
console.log('- testVisitasActivas() - Probar visitas activas');
console.log('- crearVisitaPrueba() - Crear visita de prueba');
console.log('\n💡 Ejecuta diagnosticarDashboard() para comenzar');


