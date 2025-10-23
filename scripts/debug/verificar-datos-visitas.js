/**
 * Script para verificar que los datos de visitas se guardan y muestran correctamente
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

// Función para crear una visita de prueba
async function crearVisitaPrueba() {
  console.log('🧪 Creando visita de prueba...');
  
  const visitaData = {
    residente_id: 1,
    nombre_visitante: 'Juan',
    apellido_paterno: 'Pérez',
    apellido_materno: 'García',
    documento_visitante: '12345678',
    tipo_documento: 'RUN',
    fecha_visita: new Date().toISOString().split('T')[0],
    estado: 'programada',
    observaciones: 'Visita de prueba',
    departamento_visita: 'Recursos Humanos',
    ingreso_vehiculo: true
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
    console.log('✅ Visita creada exitosamente:', data.data);
    return data.data;
  } else {
    console.error('❌ Error al crear visita:', data);
    return null;
  }
}

// Función para verificar que los datos se muestran correctamente
async function verificarDatosVisitas() {
  console.log('🔍 Verificando datos de visitas...');
  
  const { response, data, error } = await apiRequest('/api/visitas');
  
  if (error) {
    console.error('❌ Error:', error);
    return false;
  }

  if (response.ok && data.success && Array.isArray(data.data)) {
    console.log('✅ Datos obtenidos correctamente');
    console.log(`📊 Total de visitas: ${data.data.length}`);
    
    if (data.data.length > 0) {
      const primeraVisita = data.data[0];
      console.log('📋 Primera visita:', {
        id: primeraVisita.id,
        nombre_visitante: primeraVisita.nombre_visitante,
        apellido_paterno: primeraVisita.apellido_paterno,
        apellido_materno: primeraVisita.apellido_materno,
        documento_visitante: primeraVisita.documento_visitante,
        tipo_documento: primeraVisita.tipo_documento,
        fecha_visita: primeraVisita.fecha_visita,
        estado: primeraVisita.estado,
        departamento_visita: primeraVisita.departamento_visita,
        ingreso_vehiculo: primeraVisita.ingreso_vehiculo,
        observaciones: primeraVisita.observaciones
      });
      
      // Verificar que todos los campos del formulario están presentes
      const camposFormulario = [
        'nombre_visitante',
        'apellido_paterno', 
        'apellido_materno',
        'documento_visitante',
        'tipo_documento',
        'departamento_visita',
        'ingreso_vehiculo',
        'observaciones'
      ];
      
      const camposFaltantes = camposFormulario.filter(campo => 
        primeraVisita[campo] === undefined || primeraVisita[campo] === null
      );
      
      if (camposFaltantes.length === 0) {
        console.log('✅ Todos los campos del formulario están presentes');
        return true;
      } else {
        console.error('❌ Campos faltantes:', camposFaltantes);
        return false;
      }
    } else {
      console.log('⚠️ No hay visitas en la base de datos');
      return false;
    }
  } else {
    console.error('❌ Error en la respuesta:', data);
    return false;
  }
}

// Función para comparar datos del formulario con la base de datos
function compararDatosFormulario(visita) {
  console.log('🔍 Comparando datos del formulario con la base de datos...');
  
  const camposEsperados = {
    nombre_visitante: 'string',
    apellido_paterno: 'string',
    apellido_materno: 'string',
    documento_visitante: 'string',
    tipo_documento: 'string',
    departamento_visita: 'string',
    ingreso_vehiculo: 'boolean',
    observaciones: 'string'
  };
  
  const resultados = {};
  
  Object.keys(camposEsperados).forEach(campo => {
    const valor = visita[campo];
    const tipoEsperado = camposEsperados[campo];
    const tipoReal = typeof valor;
    
    resultados[campo] = {
      valor: valor,
      tipoEsperado: tipoEsperado,
      tipoReal: tipoReal,
      correcto: tipoReal === tipoEsperado
    };
  });
  
  console.log('📊 Resultados de la comparación:', resultados);
  
  const camposIncorrectos = Object.keys(resultados).filter(campo => 
    !resultados[campo].correcto
  );
  
  if (camposIncorrectos.length === 0) {
    console.log('✅ Todos los campos coinciden con el formulario');
    return true;
  } else {
    console.error('❌ Campos que no coinciden:', camposIncorrectos);
    return false;
  }
}

// Función principal de verificación
async function verificarCompletamente() {
  console.log('🔍 Iniciando verificación completa...\n');
  
  // 1. Crear visita de prueba
  console.log('1️⃣ Creando visita de prueba...');
  const visitaCreada = await crearVisitaPrueba();
  
  if (!visitaCreada) {
    console.error('❌ No se pudo crear la visita de prueba');
    return;
  }
  
  // 2. Verificar que se guardó correctamente
  console.log('\n2️⃣ Verificando que se guardó correctamente...');
  const datosOk = await verificarDatosVisitas();
  
  if (!datosOk) {
    console.error('❌ Los datos no se guardaron correctamente');
    return;
  }
  
  // 3. Comparar con el formulario
  console.log('\n3️⃣ Comparando con el formulario...');
  const { response, data } = await apiRequest('/api/visitas');
  
  if (data.success && data.data.length > 0) {
    const comparacionOk = compararDatosFormulario(data.data[0]);
    
    if (comparacionOk) {
      console.log('✅ Verificación completada exitosamente');
      console.log('🎯 Los datos del formulario coinciden con la base de datos');
    } else {
      console.error('❌ Los datos no coinciden con el formulario');
    }
  }
}

// Exportar funciones
window.verificarCompletamente = verificarCompletamente;
window.crearVisitaPrueba = crearVisitaPrueba;
window.verificarDatosVisitas = verificarDatosVisitas;
window.compararDatosFormulario = compararDatosFormulario;

console.log('🔧 Funciones de verificación disponibles:');
console.log('- verificarCompletamente() - Verificación completa');
console.log('- crearVisitaPrueba() - Crear visita de prueba');
console.log('- verificarDatosVisitas() - Verificar datos');
console.log('- compararDatosFormulario(visita) - Comparar datos');
console.log('\n💡 Ejecuta verificarCompletamente() para comenzar');


