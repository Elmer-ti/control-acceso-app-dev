/**
 * Script simple para probar la API de visitas
 * Ejecutar en la consola del navegador
 */

// Función para hacer peticiones HTTP
async function testAPI() {
  try {
    console.log('🧪 Probando API de visitas...');
    
    const response = await fetch('http://localhost:3000/api/visitas', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 Status:', response.status);
    console.log('📡 Status Text:', response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Respuesta exitosa:', data);
      return data;
    } else {
      const errorText = await response.text();
      console.error('❌ Error en la respuesta:', errorText);
      return null;
    }
  } catch (error) {
    console.error('❌ Error en la petición:', error);
    return null;
  }
}

// Función para probar la creación de una visita
async function testCreateVisita() {
  try {
    console.log('🧪 Probando creación de visita...');
    
    const visitaData = {
      residente_id: 1,
      nombre_visitante: 'Test',
      apellido_paterno: 'Usuario',
      apellido_materno: 'Prueba',
      documento_visitante: '12345678',
      tipo_documento: 'RUN',
      fecha_visita: new Date().toISOString().split('T')[0],
      estado: 'programada',
      observaciones: 'Visita de prueba',
      departamento_visita: 'Test',
      ingreso_vehiculo: false
    };
    
    const response = await fetch('http://localhost:3000/api/visitas', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(visitaData)
    });
    
    console.log('📡 Status:', response.status);
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Visita creada:', data);
      return data;
    } else {
      const errorText = await response.text();
      console.error('❌ Error al crear visita:', errorText);
      return null;
    }
  } catch (error) {
    console.error('❌ Error en la petición:', error);
    return null;
  }
}

// Función principal
async function testCompleto() {
  console.log('🔍 Iniciando pruebas completas...\n');
  
  // 1. Probar GET
  console.log('1️⃣ Probando GET /api/visitas...');
  const getResult = await testAPI();
  
  // 2. Probar POST
  console.log('\n2️⃣ Probando POST /api/visitas...');
  const postResult = await testCreateVisita();
  
  // 3. Probar GET nuevamente
  console.log('\n3️⃣ Probando GET /api/visitas después de crear...');
  const getResult2 = await testAPI();
  
  if (getResult && getResult.success) {
    console.log('✅ API funcionando correctamente');
  } else {
    console.error('❌ Problema con la API');
  }
}

// Exportar funciones
window.testAPI = testAPI;
window.testCreateVisita = testCreateVisita;
window.testCompleto = testCompleto;

console.log('🔧 Funciones de prueba disponibles:');
console.log('- testCompleto() - Prueba completa');
console.log('- testAPI() - Probar GET');
console.log('- testCreateVisita() - Probar POST');
console.log('\n💡 Ejecuta testCompleto() para comenzar');


