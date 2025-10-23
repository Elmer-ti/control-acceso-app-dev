/**
 * Script para probar la API de visitas
 * Ejecutar en la consola del navegador o como script de Node.js
 */

// Configuración - Cambiar por tu URL base
const API_BASE_URL = 'http://localhost:3000'; // o tu URL de producción
const TEST_TOKEN = 'tu-token-de-prueba'; // Token de autenticación

// Función para hacer peticiones HTTP
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${TEST_TOKEN}`
    }
  };
  
  const response = await fetch(url, { ...defaultOptions, ...options });
  const data = await response.json();
  
  console.log(`📡 ${options.method || 'GET'} ${endpoint}:`, {
    status: response.status,
    data: data
  });
  
  return { response, data };
}

// Pruebas de la API
async function testVisitasAPI() {
  console.log('🧪 Iniciando pruebas de la API de visitas...\n');
  
  try {
    // 1. Probar GET /api/visitas (lista)
    console.log('1️⃣ Probando GET /api/visitas...');
    const { data: visitasList } = await apiRequest('/api/visitas');
    
    // 2. Probar GET con filtros
    console.log('\n2️⃣ Probando GET /api/visitas con filtros...');
    const { data: visitasFiltradas } = await apiRequest('/api/visitas?estado=programada&page=1&limit=5');
    
    // 3. Crear una nueva visita
    console.log('\n3️⃣ Probando POST /api/visitas...');
    const nuevaVisita = {
      residente_id: 1, // Cambiar por un ID de residente que exista
      nombre_visitante: 'Test Visitante',
      documento_visitante: 'TEST123456',
      tipo_documento: 'CC',
      telefono_visitante: '3001234567',
      fecha_visita: new Date().toISOString().split('T')[0],
      hora_entrada: '10:00:00',
      estado: 'programada',
      observaciones: 'Visita de prueba desde API',
      vehiculo_placa: 'TEST123',
      vehiculo_modelo: 'Test Car',
      vehiculo_color: 'Azul'
    };
    
    const { data: visitaCreada } = await apiRequest('/api/visitas', {
      method: 'POST',
      body: JSON.stringify(nuevaVisita)
    });
    
    const visitaId = visitaCreada.data?.id;
    
    if (visitaId) {
      // 4. Probar GET /api/visitas/[id]
      console.log('\n4️⃣ Probando GET /api/visitas/' + visitaId + '...');
      const { data: visitaIndividual } = await apiRequest(`/api/visitas/${visitaId}`);
      
      // 5. Probar PUT /api/visitas/[id]
      console.log('\n5️⃣ Probando PUT /api/visitas/' + visitaId + '...');
      const { data: visitaActualizada } = await apiRequest(`/api/visitas/${visitaId}`, {
        method: 'PUT',
        body: JSON.stringify({
          estado: 'activa',
          observaciones: 'Visita actualizada desde API'
        })
      });
      
      // 6. Probar DELETE /api/visitas/[id]
      console.log('\n6️⃣ Probando DELETE /api/visitas/' + visitaId + '...');
      const { data: visitaEliminada } = await apiRequest(`/api/visitas/${visitaId}`, {
        method: 'DELETE'
      });
    }
    
    console.log('\n✅ Todas las pruebas completadas!');
    
  } catch (error) {
    console.error('❌ Error en las pruebas:', error);
  }
}

// Función para probar la relación con residentes
async function testResidentesRelation() {
  console.log('\n🏠 Probando relación con residentes...');
  
  try {
    const { data } = await apiRequest('/api/visitas');
    
    if (data.data && data.data.length > 0) {
      const primeraVisita = data.data[0];
      console.log('📋 Primera visita:', {
        visitante: primeraVisita.nombre_visitante,
        residente: primeraVisita.residente ? 
          `${primeraVisita.residente.nombre} ${primeraVisita.residente.apellido}` : 
          'Sin residente',
        apartamento: primeraVisita.residente?.apartamento,
        torre: primeraVisita.residente?.torre
      });
    } else {
      console.log('⚠️ No hay visitas para probar la relación');
    }
  } catch (error) {
    console.error('❌ Error probando relación:', error);
  }
}

// Función para probar filtros específicos
async function testFilters() {
  console.log('\n🔍 Probando filtros...');
  
  const filtros = [
    { name: 'Búsqueda por nombre', params: '?search=Juan' },
    { name: 'Filtro por estado', params: '?estado=programada' },
    { name: 'Filtro por fecha hoy', params: '?fecha_hoy=true' },
    { name: 'Paginación', params: '?page=1&limit=2' }
  ];
  
  for (const filtro of filtros) {
    console.log(`\n🔸 ${filtro.name}:`);
    try {
      const { data } = await apiRequest(`/api/visitas${filtro.params}`);
      console.log(`   Resultados: ${data.data?.length || 0} visitas`);
    } catch (error) {
      console.error(`   ❌ Error:`, error.message);
    }
  }
}

// Ejecutar todas las pruebas
async function runAllTests() {
  console.log('🚀 Iniciando suite completa de pruebas para la API de visitas\n');
  
  await testVisitasAPI();
  await testResidentesRelation();
  await testFilters();
  
  console.log('\n🎉 Suite de pruebas completada!');
}

// Exportar funciones para uso manual
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    testVisitasAPI,
    testResidentesRelation,
    testFilters,
    runAllTests
  };
}

// Si se ejecuta directamente
if (typeof window !== 'undefined') {
  // En el navegador
  window.testVisitasAPI = testVisitasAPI;
  window.testResidentesRelation = testResidentesRelation;
  window.testFilters = testFilters;
  window.runAllTests = runAllTests;
  
  console.log('🔧 Funciones disponibles:');
  console.log('- testVisitasAPI()');
  console.log('- testResidentesRelation()');
  console.log('- testFilters()');
  console.log('- runAllTests()');
  console.log('\n💡 Ejecuta runAllTests() para probar todo');
}


