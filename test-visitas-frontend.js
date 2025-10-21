/**
 * Script para probar la carga de visitas en el frontend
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

// Función para probar la API de visitas
async function testVisitasAPI() {
  console.log('🧪 Probando API de visitas...');
  
  const { response, data, error } = await apiRequest('/api/visitas');
  
  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok && data.success) {
    console.log('✅ API funcionando correctamente');
    console.log('📊 Estructura de respuesta:', {
      success: data.success,
      dataType: Array.isArray(data.data) ? 'array' : typeof data.data,
      dataLength: Array.isArray(data.data) ? data.data.length : 'N/A',
      total: data.total,
      pagination: data.pagination
    });
    
    if (Array.isArray(data.data) && data.data.length > 0) {
      console.log('📋 Primera visita:', data.data[0]);
    } else {
      console.log('⚠️ No hay visitas en la base de datos');
    }
    
    return data;
  } else {
    console.error('❌ Error en la API:', data);
    return null;
  }
}

// Función para simular la carga de visitas como lo hace el frontend
async function testFrontendLoad() {
  console.log('🧪 Simulando carga de visitas del frontend...');
  
  const { response, data, error } = await apiRequest('/api/visitas');
  
  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  // Simular la lógica del frontend
  if (data.success && data.data) {
    console.log('✅ Respuesta exitosa');
    console.log('📊 Datos recibidos:', data.data);
    
    if (Array.isArray(data.data)) {
      console.log(`✅ Se encontraron ${data.data.length} visitas`);
      console.log('📋 Visitas:', data.data);
    } else {
      console.log('❌ Los datos no son un array:', typeof data.data);
    }
  } else {
    console.log('❌ No hay datos o error en respuesta');
  }
}

// Función para verificar la estructura de datos
function verifyDataStructure(data) {
  console.log('🔍 Verificando estructura de datos...');
  
  if (!data || !data.success) {
    console.error('❌ Respuesta no exitosa');
    return false;
  }
  
  if (!data.data) {
    console.error('❌ No hay campo data');
    return false;
  }
  
  if (!Array.isArray(data.data)) {
    console.error('❌ data no es un array:', typeof data.data);
    return false;
  }
  
  if (data.data.length === 0) {
    console.log('⚠️ Array vacío - no hay visitas');
    return true;
  }
  
  // Verificar estructura de la primera visita
  const primeraVisita = data.data[0];
  console.log('📋 Estructura de la primera visita:', {
    id: primeraVisita.id,
    nombre_visitante: primeraVisita.nombre_visitante,
    apellido_paterno: primeraVisita.apellido_paterno,
    apellido_materno: primeraVisita.apellido_materno,
    documento_visitante: primeraVisita.documento_visitante,
    tipo_documento: primeraVisita.tipo_documento,
    fecha_visita: primeraVisita.fecha_visita,
    estado: primeraVisita.estado,
    departamento_visita: primeraVisita.departamento_visita,
    ingreso_vehiculo: primeraVisita.ingreso_vehiculo
  });
  
  return true;
}

// Función principal de diagnóstico
async function diagnosticarFrontend() {
  console.log('🔍 Iniciando diagnóstico del frontend...\n');
  
  // 1. Probar API
  console.log('1️⃣ Probando API...');
  const apiData = await testVisitasAPI();
  
  if (!apiData) {
    console.error('❌ API no funciona');
    return;
  }
  
  // 2. Simular frontend
  console.log('\n2️⃣ Simulando frontend...');
  await testFrontendLoad();
  
  // 3. Verificar estructura
  console.log('\n3️⃣ Verificando estructura...');
  const estructuraOk = verifyDataStructure(apiData);
  
  if (estructuraOk) {
    console.log('✅ Diagnóstico completado - Todo funciona correctamente');
  } else {
    console.error('❌ Problema con la estructura de datos');
  }
}

// Exportar funciones
window.diagnosticarFrontend = diagnosticarFrontend;
window.testVisitasAPI = testVisitasAPI;
window.testFrontendLoad = testFrontendLoad;
window.verifyDataStructure = verifyDataStructure;

console.log('🔧 Funciones de diagnóstico disponibles:');
console.log('- diagnosticarFrontend() - Diagnóstico completo');
console.log('- testVisitasAPI() - Probar API');
console.log('- testFrontendLoad() - Simular frontend');
console.log('- verifyDataStructure(data) - Verificar estructura');
console.log('\n💡 Ejecuta diagnosticarFrontend() para comenzar');


