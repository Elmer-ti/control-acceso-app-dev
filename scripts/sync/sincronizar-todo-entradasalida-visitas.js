/**
 * Script para sincronizar TODO el contenido de entradasalida a visitas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function sincronizarTodoEntradasalidaVisitas() {
  console.log('🔄 Sincronizando TODO el contenido de entradasalida a visitas...\n');

  try {
    // 1. Obtener todos los datos de entradasalida
    console.log('1️⃣ Obteniendo todos los datos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .order('fecha', { ascending: true });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`✅ Total registros en entradasalida: ${entradasalidaData?.length || 0}`);

    if (!entradasalidaData || entradasalidaData.length === 0) {
      console.log('⚠️  No hay datos en entradasalida para sincronizar');
      return;
    }

    // 2. Mostrar estructura completa
    console.log('\n2️⃣ Estructura completa de entradasalida:');
    const primerRegistro = entradasalidaData[0];
    Object.entries(primerRegistro).forEach(([campo, valor], index) => {
      console.log(`   ${index + 1}. ${campo}: ${valor} (${typeof valor})`);
    });

    // 3. Verificar visitas existentes
    console.log('\n3️⃣ Verificando visitas existentes...');
    
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, observaciones')
      .ilike('observaciones', '%entradasalida%');

    if (errorVisitas) {
      console.error('❌ Error verificando visitas existentes:', errorVisitas);
      return;
    }

    console.log(`📊 Visitas ya sincronizadas: ${visitasExistentes?.length || 0}`);

    // 4. Crear visitas para TODOS los registros de entradasalida
    console.log('\n4️⃣ Creando visitas para todos los registros...');
    
    const visitasParaCrear = entradasalidaData.map((registro, index) => {
      const fecha = new Date(registro.fecha);
      const fechaVisita = fecha.toISOString().split('T')[0];
      const horaEntrada = fecha.toTimeString().split(' ')[0];

      // Determinar estado basado en i_o
      let estado = 'programada';
      if (registro.i_o === 'I' || registro.i_o === 'ENTRADA') {
        estado = 'activa';
      } else if (registro.i_o === 'O' || registro.i_o === 'SALIDA') {
        estado = 'completada';
      }

      return {
        residente_id: 1, // Por defecto
        nombre_visitante: `Visitante ${registro.rut}`,
        apellido_paterno: '',
        apellido_materno: '',
        documento_visitante: registro.rut || '',
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fechaVisita,
        hora_entrada: horaEntrada,
        hora_salida: estado === 'completada' ? horaEntrada : null,
        estado: estado,
        observaciones: `Sincronizado desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha original: ${registro.fecha}`,
        vehiculo_placa: '',
        vehiculo_modelo: '',
        vehiculo_color: '',
        departamento_visita: '',
        ingreso_vehiculo: false,
        created_at: registro.created_at || new Date().toISOString(),
        updated_at: registro.updated_at || new Date().toISOString()
      };
    });

    console.log(`📊 Visitas a crear: ${visitasParaCrear.length}`);

    // 5. Insertar visitas en lotes para evitar límites
    const loteSize = 10;
    const lotes = [];
    for (let i = 0; i < visitasParaCrear.length; i += loteSize) {
      lotes.push(visitasParaCrear.slice(i, i + loteSize));
    }

    console.log(`📊 Procesando en ${lotes.length} lotes de ${loteSize} registros cada uno...`);

    let totalCreadas = 0;
    let totalErrores = 0;

    for (let i = 0; i < lotes.length; i++) {
      const lote = lotes[i];
      console.log(`\n   Procesando lote ${i + 1}/${lotes.length} (${lote.length} registros)...`);

      try {
        const { data: visitasCreadas, error: errorCreacion } = await supabase
          .from('visitas')
          .insert(lote)
          .select();

        if (errorCreacion) {
          console.error(`❌ Error en lote ${i + 1}:`, errorCreacion);
          totalErrores += lote.length;
        } else {
          console.log(`✅ Lote ${i + 1} procesado: ${visitasCreadas?.length || 0} visitas creadas`);
          totalCreadas += visitasCreadas?.length || 0;
        }
      } catch (error) {
        console.error(`❌ Error procesando lote ${i + 1}:`, error);
        totalErrores += lote.length;
      }
    }

    // 6. Mostrar estadísticas finales
    console.log('\n5️⃣ Estadísticas finales:');
    console.log(`📊 Visitas creadas: ${totalCreadas}`);
    console.log(`📊 Errores: ${totalErrores}`);
    console.log(`📊 Total registros en entradasalida: ${entradasalidaData.length}`);

    // 7. Verificar estado final
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    if (errorTotal) {
      console.error('❌ Error obteniendo total de visitas:', errorTotal);
    } else {
      console.log(`📊 Total de visitas en la base de datos: ${totalVisitas?.length || 0}`);
      
      const porcentajeSincronizacion = entradasalidaData.length > 0 
        ? Math.round(((totalVisitas?.length || 0) / entradasalidaData.length) * 100)
        : 0;
      
      console.log(`📊 Porcentaje de sincronización: ${porcentajeSincronizacion}%`);
    }

    // 8. Mostrar muestra de visitas creadas
    console.log('\n6️⃣ Muestra de visitas creadas:');
    
    const { data: visitasRecientes, error: errorRecientes } = await supabase
      .from('visitas')
      .select('*')
      .ilike('observaciones', '%entradasalida%')
      .order('created_at', { ascending: false })
      .limit(5);

    if (errorRecientes) {
      console.error('❌ Error obteniendo visitas recientes:', errorRecientes);
    } else if (visitasRecientes && visitasRecientes.length > 0) {
      visitasRecientes.forEach((visita, index) => {
        console.log(`\n   Visita ${index + 1}:`);
        console.log(`     ID: ${visita.id}`);
        console.log(`     Visitante: ${visita.nombre_visitante}`);
        console.log(`     RUT: ${visita.documento_visitante}`);
        console.log(`     Fecha: ${visita.fecha_visita}`);
        console.log(`     Estado: ${visita.estado}`);
        console.log(`     Observaciones: ${visita.observaciones}`);
      });
    }

    console.log('\n✅ Sincronización completa finalizada');

  } catch (error) {
    console.error('❌ Error en sincronización:', error);
  }
}

// Función para verificar estado de sincronización
async function verificarEstadoSincronizacion() {
  console.log('📊 Verificando estado de sincronización...\n');

  try {
    // 1. Contar registros en entradasalida
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('id', { count: 'exact' });

    if (errorEntradasalida) {
      console.error('❌ Error contando entradasalida:', errorEntradasalida);
      return;
    }

    // 2. Contar visitas sincronizadas
    const { data: visitasSincronizadas, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' })
      .ilike('observaciones', '%entradasalida%');

    if (errorVisitas) {
      console.error('❌ Error contando visitas sincronizadas:', errorVisitas);
      return;
    }

    // 3. Contar total de visitas
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    if (errorTotal) {
      console.error('❌ Error contando total de visitas:', errorTotal);
      return;
    }

    const registrosEntradasalida = entradasalidaData?.length || 0;
    const visitasSincronizadasCount = visitasSincronizadas?.length || 0;
    const totalVisitasCount = totalVisitas?.length || 0;

    const porcentajeSincronizacion = registrosEntradasalida > 0 
      ? Math.round((visitasSincronizadasCount / registrosEntradasalida) * 100)
      : 0;

    console.log('📊 Estado de sincronización:');
    console.log(`   - Registros en entradasalida: ${registrosEntradasalida}`);
    console.log(`   - Visitas sincronizadas: ${visitasSincronizadasCount}`);
    console.log(`   - Total de visitas: ${totalVisitasCount}`);
    console.log(`   - Porcentaje de sincronización: ${porcentajeSincronizacion}%`);

    if (porcentajeSincronizacion === 100) {
      console.log('✅ Sincronización completa');
    } else if (porcentajeSincronizacion > 0) {
      console.log('⚠️  Sincronización parcial');
    } else {
      console.log('❌ Sin sincronización');
    }

  } catch (error) {
    console.error('❌ Error verificando estado:', error);
  }
}

// Exportar funciones
module.exports = {
  sincronizarTodoEntradasalidaVisitas,
  verificarEstadoSincronizacion
};

// Si se ejecuta directamente
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.includes('--verificar')) {
    verificarEstadoSincronizacion();
  } else {
    sincronizarTodoEntradasalidaVisitas();
  }
}
