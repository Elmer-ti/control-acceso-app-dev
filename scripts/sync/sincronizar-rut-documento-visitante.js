/**
 * Script para sincronizar entradasalida.rut con visitas.documento_visitante
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function sincronizarRutDocumentoVisitante() {
  console.log('🔄 Sincronizando entradasalida.rut con visitas.documento_visitante...\n');

  try {
    // 1. Verificar estado actual
    console.log('1️⃣ Verificando estado actual...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*');

    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*');

    if (errorEntradasalida || errorVisitas) {
      console.error('❌ Error verificando datos:', errorEntradasalida || errorVisitas);
      return;
    }

    console.log(`📊 Registros en entradasalida: ${entradasalidaData?.length || 0}`);
    console.log(`📊 Registros en visitas: ${visitasData?.length || 0}`);

    // 2. Obtener RUTs únicos de entradasalida
    const rutsUnicosEntradasalida = [...new Set(
      entradasalidaData
        ?.map(e => e.rut)
        .filter(rut => rut && rut.trim() !== '') || []
    )];

    console.log(`📊 RUTs únicos en entradasalida: ${rutsUnicosEntradasalida.length}`);

    // 3. Obtener documentos únicos de visitas
    const documentosUnicosVisitas = [...new Set(
      visitasData
        ?.map(v => v.documento_visitante)
        .filter(doc => doc && doc.trim() !== '') || []
    )];

    console.log(`📊 Documentos únicos en visitas: ${documentosUnicosVisitas.length}`);

    // 4. Identificar RUTs pendientes de sincronización
    const rutsPendientes = rutsUnicosEntradasalida.filter(rut => 
      !documentosUnicosVisitas.includes(rut)
    );

    console.log(`📊 RUTs pendientes de sincronización: ${rutsPendientes.length}`);

    if (rutsPendientes.length === 0) {
      console.log('✅ Todos los RUTs ya están sincronizados');
      
      // Verificar estado final
      const porcentajeSincronizacion = entradasalidaData.length > 0 
        ? Math.round((documentosUnicosVisitas.length / entradasalidaData.length) * 100)
        : 0;

      console.log(`📊 Porcentaje de sincronización: ${porcentajeSincronizacion}%`);
      return;
    }

    // 5. Obtener registros completos de entradasalida para RUTs pendientes
    console.log('\n2️⃣ Obteniendo registros completos...');
    
    const { data: registrosPendientes, error: errorRegistros } = await supabase
      .from('entradasalida')
      .select('*')
      .in('rut', rutsPendientes);

    if (errorRegistros) {
      console.error('❌ Error obteniendo registros pendientes:', errorRegistros);
      return;
    }

    console.log(`📊 Registros pendientes: ${registrosPendientes?.length || 0}`);

    if (registrosPendientes && registrosPendientes.length === 0) {
      console.log('⚠️  No hay registros pendientes para sincronizar');
      return;
    }

    // 6. Crear visitas para registros pendientes
    console.log('\n3️⃣ Creando visitas para registros pendientes...');
    
    const visitasParaCrear = registrosPendientes.map(registro => {
      const fecha = new Date(registro.fecha);
      const fechaVisita = fecha.toISOString().split('T')[0];
      const horaEntrada = fecha.toTimeString().split(' ')[0];

      let estado = 'programada';
      if (registro.i_o === 'I' || registro.i_o === 'ENTRADA') {
        estado = 'activa';
      } else if (registro.i_o === 'O' || registro.i_o === 'SALIDA') {
        estado = 'completada';
      }

      return {
        residente_id: 1,
        nombre_visitante: `Visitante ${registro.rut}`,
        apellido_paterno: '',
        apellido_materno: '',
        documento_visitante: registro.rut, // Mapear rut a documento_visitante
        tipo_documento: 'RUN',
        telefono_visitante: '',
        fecha_visita: fechaVisita,
        hora_entrada: horaEntrada,
        estado: estado,
        observaciones: `Sincronizado desde entradasalida - ID: ${registro.id} - Tipo: ${registro.i_o} - Fecha: ${registro.fecha}`,
        vehiculo_placa: '',
        vehiculo_modelo: '',
        vehiculo_color: '',
        departamento_visita: '',
        ingreso_vehiculo: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
    });

    console.log(`📊 Visitas a crear: ${visitasParaCrear.length}`);

    // 7. Insertar visitas en lotes
    console.log('\n4️⃣ Insertando visitas en lotes...');
    
    const loteSize = 10;
    const lotes = [];
    for (let i = 0; i < visitasParaCrear.length; i += loteSize) {
      lotes.push(visitasParaCrear.slice(i, i + loteSize));
    }

    console.log(`📊 Procesando en ${lotes.length} lotes de máximo ${loteSize} registros...`);

    let totalCreadas = 0;
    let totalErrores = 0;

    for (let i = 0; i < lotes.length; i++) {
      const lote = lotes[i];
      console.log(`   Procesando lote ${i + 1}/${lotes.length} (${lote.length} registros)...`);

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

    console.log(`✅ Visitas creadas: ${totalCreadas}, Errores: ${totalErrores}`);

    // 8. Verificar estado final
    console.log('\n5️⃣ Verificando estado final...');
    
    const { data: totalVisitas, error: errorTotal } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' });

    const { data: visitasConDocumento, error: errorDocumento } = await supabase
      .from('visitas')
      .select('id', { count: 'exact' })
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '');

    if (errorTotal || errorDocumento) {
      console.error('❌ Error verificando estado final:', errorTotal || errorDocumento);
      return;
    }

    const porcentajeSincronizacion = entradasalidaData.length > 0 
      ? Math.round(((visitasConDocumento?.length || 0) / entradasalidaData.length) * 100)
      : 0;

    console.log(`📊 Estado final:`);
    console.log(`   - Total visitas: ${totalVisitas?.length || 0}`);
    console.log(`   - Visitas con documento: ${visitasConDocumento?.length || 0}`);
    console.log(`   - Registros entradasalida: ${entradasalidaData.length}`);
    console.log(`   - Porcentaje de sincronización: ${porcentajeSincronizacion}%`);

    if (porcentajeSincronizacion >= 100) {
      console.log('✅ Sincronización completa: Todos los ingresos están en visitas');
    } else {
      console.log(`⚠️  Sincronización parcial: ${porcentajeSincronizacion}%`);
    }

    // 9. Mostrar muestra de visitas sincronizadas
    console.log('\n6️⃣ Muestra de visitas sincronizadas:');
    
    const { data: visitasRecientes, error: errorRecientes } = await supabase
      .from('visitas')
      .select('id, nombre_visitante, documento_visitante, estado, observaciones')
      .not('documento_visitante', 'is', null)
      .neq('documento_visitante', '')
      .order('created_at', { ascending: false })
      .limit(5);

    if (errorRecientes) {
      console.error('❌ Error obteniendo visitas recientes:', errorRecientes);
    } else if (visitasRecientes && visitasRecientes.length > 0) {
      visitasRecientes.forEach((visita, index) => {
        console.log(`\n   Visita ${index + 1}:`);
        console.log(`     ID: ${visita.id}`);
        console.log(`     Nombre: ${visita.nombre_visitante}`);
        console.log(`     Documento: ${visita.documento_visitante}`);
        console.log(`     Estado: ${visita.estado}`);
        console.log(`     Observaciones: ${visita.observaciones}`);
      });
    }

    console.log('\n✅ Sincronización completada');

  } catch (error) {
    console.error('❌ Error en sincronización:', error);
  }
}

// Exportar función
module.exports = {
  sincronizarRutDocumentoVisitante
};

// Si se ejecuta directamente
if (require.main === module) {
  sincronizarRutDocumentoVisitante();
}
