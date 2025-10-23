/**
 * Script para verificar la estructura completa de entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarEstructuraCompletaEntradasalida() {
  console.log('🔍 Verificando estructura completa de entradasalida...\n');

  try {
    // 1. Obtener todos los datos de entradasalida
    console.log('1️⃣ Obteniendo datos completos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .limit(10);

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`✅ Registros encontrados: ${entradasalidaData?.length || 0}`);

    if (entradasalidaData && entradasalidaData.length > 0) {
      console.log('📋 Estructura completa de entradasalida:');
      const primerRegistro = entradasalidaData[0];
      Object.keys(primerRegistro).forEach((campo, index) => {
        const valor = primerRegistro[campo];
        const tipo = typeof valor;
        console.log(`   ${index + 1}. ${campo}: ${valor} (${tipo})`);
      });

      console.log('\n📋 Muestra de datos:');
      entradasalidaData.slice(0, 3).forEach((registro, index) => {
        console.log(`\n   Registro ${index + 1}:`);
        Object.entries(registro).forEach(([campo, valor]) => {
          console.log(`     ${campo}: ${valor}`);
        });
      });
    }

    // 2. Verificar estructura de visitas
    console.log('\n2️⃣ Verificando estructura de visitas...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .limit(5);

    if (errorVisitas) {
      console.error('❌ Error obteniendo datos de visitas:', errorVisitas);
      return;
    }

    console.log(`✅ Registros en visitas: ${visitasData?.length || 0}`);

    if (visitasData && visitasData.length > 0) {
      console.log('📋 Estructura de visitas:');
      const primerRegistro = visitasData[0];
      Object.keys(primerRegistro).forEach((campo, index) => {
        const valor = primerRegistro[campo];
        const tipo = typeof valor;
        console.log(`   ${index + 1}. ${campo}: ${valor} (${tipo})`);
      });
    }

    // 3. Mapear campos de entradasalida a visitas
    console.log('\n3️⃣ Mapeando campos de entradasalida a visitas...');
    
    const mapeoCampos = {
      'entradasalida': 'visitas',
      'rut': 'documento_visitante',
      'fecha': 'fecha_visita + hora_entrada',
      'i_o': 'estado (I=activa, O=completada)',
      'nombre': 'nombre_visitante',
      'apellido': 'apellido_paterno + apellido_materno',
      'telefono': 'telefono_visitante',
      'vehiculo': 'vehiculo_placa + vehiculo_modelo + vehiculo_color',
      'observaciones': 'observaciones'
    };

    console.log('📋 Mapeo de campos:');
    Object.entries(mapeoCampos).forEach(([origen, destino], index) => {
      console.log(`   ${index + 1}. ${origen} → ${destino}`);
    });

    // 4. Identificar campos faltantes
    console.log('\n4️⃣ Identificando campos faltantes...');
    
    const camposEntradasalida = entradasalidaData && entradasalidaData.length > 0 
      ? Object.keys(entradasalidaData[0]) 
      : [];
    
    const camposVisitas = visitasData && visitasData.length > 0 
      ? Object.keys(visitasData[0]) 
      : [];

    const camposFaltantes = camposEntradasalida.filter(campo => 
      !camposVisitas.some(campoVisita => 
        campoVisita.toLowerCase().includes(campo.toLowerCase()) ||
        campo.toLowerCase().includes(campoVisita.toLowerCase())
      )
    );

    console.log(`📊 Campos en entradasalida: ${camposEntradasalida.length}`);
    console.log(`📊 Campos en visitas: ${camposVisitas.length}`);
    console.log(`📊 Campos faltantes: ${camposFaltantes.length}`);

    if (camposFaltantes.length > 0) {
      console.log('⚠️  Campos que no se están mapeando:');
      camposFaltantes.forEach((campo, index) => {
        console.log(`   ${index + 1}. ${campo}`);
      });
    }

    // 5. Proponer sincronización completa
    console.log('\n5️⃣ Propuesta de sincronización completa...');
    
    console.log('🔧 Campos a sincronizar:');
    camposEntradasalida.forEach((campo, index) => {
      const valorEjemplo = entradasalidaData[0][campo];
      console.log(`   ${index + 1}. ${campo}: ${valorEjemplo}`);
    });

    console.log('\n📋 Estrategia de sincronización:');
    console.log('   1. Crear una visita por cada registro de entradasalida');
    console.log('   2. Mapear todos los campos disponibles');
    console.log('   3. Preservar información original en observaciones');
    console.log('   4. Mantener relación con entradasalida');

    return {
      camposEntradasalida,
      camposVisitas,
      camposFaltantes,
      mapeoCampos
    };

  } catch (error) {
    console.error('❌ Error en verificación:', error);
    return null;
  }
}

// Función para crear sincronización completa
async function crearSincronizacionCompleta() {
  console.log('🔄 Creando sincronización completa de entradasalida a visitas...\n');

  try {
    // 1. Obtener todos los datos de entradasalida
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*');

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Registros en entradasalida: ${entradasalidaData?.length || 0}`);

    if (!entradasalidaData || entradasalidaData.length === 0) {
      console.log('⚠️  No hay datos en entradasalida para sincronizar');
      return;
    }

    // 2. Verificar registros ya sincronizados
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('documento_visitante, observaciones')
      .ilike('observaciones', '%entradasalida%');

    if (errorVisitas) {
      console.error('❌ Error verificando visitas existentes:', errorVisitas);
      return;
    }

    const rutsSincronizados = visitasExistentes?.map(v => v.documento_visitante) || [];
    const registrosParaSincronizar = entradasalidaData.filter(registro => 
      !rutsSincronizados.includes(registro.rut)
    );

    console.log(`📊 Registros ya sincronizados: ${rutsSincronizados.length}`);
    console.log(`📊 Registros para sincronizar: ${registrosParaSincronizar.length}`);

    if (registrosParaSincronizar.length === 0) {
      console.log('✅ Todos los registros ya están sincronizados');
      return;
    }

    // 3. Crear visitas para registros no sincronizados
    const visitasParaCrear = registrosParaSincronizar.map(registro => {
      const fecha = new Date(registro.fecha);
      const fechaVisita = fecha.toISOString().split('T')[0];
      const horaEntrada = fecha.toTimeString().split(' ')[0];

      return {
        residente_id: 1, // Por defecto
        nombre_visitante: registro.nombre || 'Visitante',
        apellido_paterno: registro.apellido || '',
        apellido_materno: '',
        documento_visitante: registro.rut || '',
        tipo_documento: 'RUN',
        telefono_visitante: registro.telefono || '',
        fecha_visita: fechaVisita,
        hora_entrada: horaEntrada,
        estado: registro.i_o === 'I' ? 'activa' : 'completada',
        observaciones: `Sincronizado desde entradasalida - ID: ${registro.id} - ${registro.observaciones || ''}`,
        vehiculo_placa: registro.vehiculo || '',
        vehiculo_modelo: '',
        vehiculo_color: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    // 4. Insertar visitas
    const { data: visitasCreadas, error: errorCreacion } = await supabase
      .from('visitas')
      .insert(visitasParaCrear)
      .select();

    if (errorCreacion) {
      console.error('❌ Error creando visitas:', errorCreacion);
      return;
    }

    console.log(`✅ Visitas creadas: ${visitasCreadas?.length || 0}`);

    // 5. Mostrar estadísticas finales
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    if (errorTotal) {
      console.error('❌ Error obteniendo total de visitas:', errorTotal);
      return;
    }

    console.log(`📊 Total de visitas: ${totalVisitas?.length || 0}`);
    console.log(`📊 Registros en entradasalida: ${entradasalidaData.length}`);
    console.log(`📊 Porcentaje de sincronización: ${Math.round(((totalVisitas?.length || 0) / entradasalidaData.length) * 100)}%`);

  } catch (error) {
    console.error('❌ Error en sincronización:', error);
  }
}

// Exportar funciones
module.exports = {
  verificarEstructuraCompletaEntradasalida,
  crearSincronizacionCompleta
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--sincronizar')) {
    crearSincronizacionCompleta();
  } else {
    verificarEstructuraCompletaEntradasalida();
  }
}
