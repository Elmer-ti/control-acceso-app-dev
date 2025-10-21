/**
 * Script de debug para la API de visitas
 * Ejecutar en la consola del navegador para diagnosticar problemas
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

// Función para probar la creación de una visita
async function testCreateVisita() {
  console.log('🧪 Probando creación de visita...');
  
  const visitaData = {
    residente_id: 1, // Cambiar por un ID que exista
    nombre_visitante: 'Test Visitante',
    apellido_paterno: 'Pérez',
    apellido_materno: 'García',
    documento_visitante: 'TEST123456',
    tipo_documento: 'RUN',
    fecha_visita: new Date().toISOString().split('T')[0],
    estado: 'programada',
    observaciones: 'Visita de prueba',
    departamento_visita: 'Recursos Humanos',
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

  if (response.ok) {
    console.log('✅ Visita creada exitosamente:', data);
    return data.data;
  } else {
    console.error('❌ Error en la respuesta:', data);
    return null;
  }
}

// Función para probar la obtención de visitas
async function testGetVisitas() {
  console.log('🧪 Probando obtención de visitas...');
  
  const { response, data, error } = await apiRequest('/api/visitas');
  
  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok) {
    console.log('✅ Visitas obtenidas:', data);
    return data;
  } else {
    console.error('❌ Error en la respuesta:', data);
    return null;
  }
}

// Función para probar la obtención de residentes
async function testGetResidentes() {
  console.log('🧪 Probando obtención de residentes...');
  
  const { response, data, error } = await apiRequest('/api/residentes?limit=5');
  
  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok) {
    console.log('✅ Residentes obtenidos:', data);
    return data;
  } else {
    console.error('❌ Error en la respuesta:', data);
    return null;
  }
}

// Función para verificar la estructura de la tabla
async function testTableStructure() {
  console.log('🧪 Verificando estructura de la tabla...');
  
  // Probar crear una visita con datos mínimos
  const minimalData = {
    residente_id: 1,
    nombre_visitante: 'Test',
    documento_visitante: '123456',
    fecha_visita: new Date().toISOString().split('T')[0],
    estado: 'programada'
  };

  const { response, data, error } = await apiRequest('/api/visitas', {
    method: 'POST',
    body: JSON.stringify(minimalData)
  });

  if (error) {
    console.error('❌ Error de estructura:', error);
    return false;
  }

  if (response.ok) {
    console.log('✅ Estructura de tabla correcta');
    return true;
  } else {
    console.error('❌ Error en estructura:', data);
    return false;
  }
}

// Función principal de diagnóstico
async function diagnosticarVisitas() {
  console.log('🔍 Iniciando diagnóstico de visitas...\n');
  
  // 1. Probar obtención de residentes
  console.log('1️⃣ Probando residentes...');
  const residentes = await testGetResidentes();
  
  if (!residentes || !residentes.data || residentes.data.length === 0) {
    console.error('❌ No hay residentes disponibles. Crear residentes primero.');
    return;
  }
  
  // 2. Probar estructura de tabla
  console.log('\n2️⃣ Probando estructura de tabla...');
  const estructuraOk = await testTableStructure();
  
  if (!estructuraOk) {
    console.error('❌ Problema con la estructura de la tabla. Ejecutar migrar-tabla-visitas.sql');
    return;
  }
  
  // 3. Probar obtención de visitas
  console.log('\n3️⃣ Probando obtención de visitas...');
  await testGetVisitas();
  
  // 4. Probar creación de visita
  console.log('\n4️⃣ Probando creación de visita...');
  const visitaCreada = await testCreateVisita();
  
  if (visitaCreada) {
    console.log('✅ Diagnóstico completado exitosamente');
  } else {
    console.error('❌ Error en la creación de visitas');
  }
}

// Exportar funciones para uso manual
window.diagnosticarVisitas = diagnosticarVisitas;
window.testCreateVisita = testCreateVisita;
window.testGetVisitas = testGetVisitas;
window.testGetResidentes = testGetResidentes;
window.testTableStructure = testTableStructure;

console.log('🔧 Funciones de diagnóstico disponibles:');
console.log('- diagnosticarVisitas() - Diagnóstico completo');
console.log('- testCreateVisita() - Probar creación');
console.log('- testGetVisitas() - Probar obtención');
console.log('- testGetResidentes() - Probar residentes');
console.log('- testTableStructure() - Probar estructura');
console.log('\n💡 Ejecuta diagnosticarVisitas() para comenzar');


