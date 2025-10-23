/**
 * Script para diagnosticar la sincronización entre formulario y tabla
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

// Función para crear una visita con datos específicos
async function crearVisitaConDatos() {
  console.log('🧪 Creando visita con datos específicos...');
  
  const datosFormulario = {
    nombre_visitante: 'María',
    apellido_paterno: 'González',
    apellido_materno: 'López',
    documento_visitante: '98765432',
    tipo_documento: 'PASAPORTE',
    departamento_visita: 'Contabilidad',
    ingreso_vehiculo: true,
    observaciones: 'Visita de diagnóstico'
  };

  const visitaData = {
    residente_id: 1,
    nombre_visitante: datosFormulario.nombre_visitante,
    apellido_paterno: datosFormulario.apellido_paterno,
    apellido_materno: datosFormulario.apellido_materno,
    documento_visitante: datosFormulario.documento_visitante,
    tipo_documento: datosFormulario.tipo_documento,
    fecha_visita: new Date().toISOString().split('T')[0],
    estado: 'programada',
    observaciones: datosFormulario.observaciones,
    departamento_visita: datosFormulario.departamento_visita,
    ingreso_vehiculo: datosFormulario.ingreso_vehiculo,
  };

  console.log('📝 Datos del formulario:', datosFormulario);
  console.log('📝 Datos mapeados para API:', visitaData);

  const { response, data, error } = await apiRequest('/api/visitas', {
    method: 'POST',
    body: JSON.stringify(visitaData)
  });

  if (error) {
    console.error('❌ Error:', error);
    return null;
  }

  if (response.ok && data.success) {
    console.log('✅ Visita creada exitosamente');
    return { datosFormulario, visitaCreada: data.data };
  } else {
    console.error('❌ Error al crear visita:', data);
    return null;
  }
}

// Función para verificar que los datos se muestran correctamente en la tabla
async function verificarDatosEnTabla() {
  console.log('🔍 Verificando datos en la tabla...');
  
  const { response, data, error } = await apiRequest('/api/visitas');
  
  if (error) {
    console.error('❌ Error:', error);
    return false;
  }

  if (response.ok && data.success && Array.isArray(data.data) && data.data.length > 0) {
    const ultimaVisita = data.data[0]; // La más reciente
    console.log('📋 Última visita en la base de datos:', ultimaVisita);
    
    // Verificar campos específicos
    const camposVerificados = {
      nombre_visitante: ultimaVisita.nombre_visitante,
      apellido_paterno: ultimaVisita.apellido_paterno,
      apellido_materno: ultimaVisita.apellido_materno,
      documento_visitante: ultimaVisita.documento_visitante,
      tipo_documento: ultimaVisita.tipo_documento,
      departamento_visita: ultimaVisita.departamento_visita,
      ingreso_vehiculo: ultimaVisita.ingreso_vehiculo,
      observaciones: ultimaVisita.observaciones
    };
    
    console.log('🔍 Campos verificados:', camposVerificados);
    
    // Verificar que no hay campos undefined o null
    const camposFaltantes = Object.keys(camposVerificados).filter(campo => 
      camposVerificados[campo] === undefined || camposVerificados[campo] === null
    );
    
    if (camposFaltantes.length === 0) {
      console.log('✅ Todos los campos están presentes');
      return true;
    } else {
      console.error('❌ Campos faltantes:', camposFaltantes);
      return false;
    }
  } else {
    console.log('⚠️ No hay visitas en la base de datos');
    return false;
  }
}

// Función para comparar datos del formulario con la base de datos
async function compararFormularioConBaseDatos() {
  console.log('🔍 Comparando formulario con base de datos...');
  
  // Crear visita
  const resultado = await crearVisitaConDatos();
  if (!resultado) {
    console.error('❌ No se pudo crear la visita');
    return false;
  }
  
  const { datosFormulario, visitaCreada } = resultado;
  
  // Verificar datos en la tabla
  const datosOk = await verificarDatosEnTabla();
  if (!datosOk) {
    console.error('❌ Los datos no se muestran correctamente en la tabla');
    return false;
  }
  
  // Comparar campo por campo
  const comparaciones = {
    nombre_visitante: {
      formulario: datosFormulario.nombre_visitante,
      baseDatos: visitaCreada.nombre_visitante,
      coincide: datosFormulario.nombre_visitante === visitaCreada.nombre_visitante
    },
    apellido_paterno: {
      formulario: datosFormulario.apellido_paterno,
      baseDatos: visitaCreada.apellido_paterno,
      coincide: datosFormulario.apellido_paterno === visitaCreada.apellido_paterno
    },
    apellido_materno: {
      formulario: datosFormulario.apellido_materno,
      baseDatos: visitaCreada.apellido_materno,
      coincide: datosFormulario.apellido_materno === visitaCreada.apellido_materno
    },
    documento_visitante: {
      formulario: datosFormulario.documento_visitante,
      baseDatos: visitaCreada.documento_visitante,
      coincide: datosFormulario.documento_visitante === visitaCreada.documento_visitante
    },
    tipo_documento: {
      formulario: datosFormulario.tipo_documento,
      baseDatos: visitaCreada.tipo_documento,
      coincide: datosFormulario.tipo_documento === visitaCreada.tipo_documento
    },
    departamento_visita: {
      formulario: datosFormulario.departamento_visita,
      baseDatos: visitaCreada.departamento_visita,
      coincide: datosFormulario.departamento_visita === visitaCreada.departamento_visita
    },
    ingreso_vehiculo: {
      formulario: datosFormulario.ingreso_vehiculo,
      baseDatos: visitaCreada.ingreso_vehiculo,
      coincide: datosFormulario.ingreso_vehiculo === visitaCreada.ingreso_vehiculo
    },
    observaciones: {
      formulario: datosFormulario.observaciones,
      baseDatos: visitaCreada.observaciones,
      coincide: datosFormulario.observaciones === visitaCreada.observaciones
    }
  };
  
  console.log('📊 Comparaciones detalladas:', comparaciones);
  
  const camposNoCoinciden = Object.keys(comparaciones).filter(campo => 
    !comparaciones[campo].coincide
  );
  
  if (camposNoCoinciden.length === 0) {
    console.log('✅ Todos los campos coinciden entre formulario y base de datos');
    return true;
  } else {
    console.error('❌ Campos que no coinciden:', camposNoCoinciden);
    return false;
  }
}

// Función principal de diagnóstico
async function diagnosticarSincronizacion() {
  console.log('🔍 Iniciando diagnóstico de sincronización...\n');
  
  // 1. Comparar formulario con base de datos
  console.log('1️⃣ Comparando formulario con base de datos...');
  const sincronizacionOk = await compararFormularioConBaseDatos();
  
  if (sincronizacionOk) {
    console.log('✅ Sincronización funcionando correctamente');
  } else {
    console.error('❌ Problema de sincronización detectado');
  }
  
  // 2. Verificar datos en la tabla
  console.log('\n2️⃣ Verificando datos en la tabla...');
  const tablaOk = await verificarDatosEnTabla();
  
  if (tablaOk) {
    console.log('✅ Los datos se muestran correctamente en la tabla');
  } else {
    console.error('❌ Problema con la visualización en la tabla');
  }
}

// Exportar funciones
window.diagnosticarSincronizacion = diagnosticarSincronizacion;
window.crearVisitaConDatos = crearVisitaConDatos;
window.verificarDatosEnTabla = verificarDatosEnTabla;
window.compararFormularioConBaseDatos = compararFormularioConBaseDatos;

console.log('🔧 Funciones de diagnóstico disponibles:');
console.log('- diagnosticarSincronizacion() - Diagnóstico completo');
console.log('- crearVisitaConDatos() - Crear visita con datos específicos');
console.log('- verificarDatosEnTabla() - Verificar datos en la tabla');
console.log('- compararFormularioConBaseDatos() - Comparar formulario con BD');
console.log('\n💡 Ejecuta diagnosticarSincronizacion() para comenzar');


