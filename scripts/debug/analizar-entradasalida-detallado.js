/**
 * Script para analizar detalladamente los datos de entradasalida
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración directa
const supabaseUrl = 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function analizarEntradasalidaDetallado() {
  console.log('🔍 Analizando datos de entradasalida detalladamente...\n');

  try {
    // 1. Obtener todos los datos de entradasalida
    console.log('1️⃣ Obteniendo datos de entradasalida...');
    
    const { data: entradasalidaData, error: errorEntradasalida } = await supabase
      .from('entradasalida')
      .select('*')
      .order('fecha', { ascending: false });

    if (errorEntradasalida) {
      console.error('❌ Error obteniendo datos de entradasalida:', errorEntradasalida);
      return;
    }

    console.log(`📊 Total registros en entradasalida: ${entradasalidaData?.length || 0}`);

    // 2. Analizar por RUT
    console.log('\n2️⃣ Analizando por RUT...');
    
    const rutCounts = {};
    const rutsConDatos = [];
    const rutsSinDatos = [];

    entradasalidaData.forEach(registro => {
      if (registro.rut && registro.rut.trim() !== '') {
        if (!rutCounts[registro.rut]) {
          rutCounts[registro.rut] = 0;
        }
        rutCounts[registro.rut]++;
        rutsConDatos.push(registro);
      } else {
        rutsSinDatos.push(registro);
      }
    });

    console.log(`📊 RUTs con datos: ${rutsConDatos.length}`);
    console.log(`📊 RUTs sin datos: ${rutsSinDatos.length}`);
    console.log(`📊 RUTs únicos: ${Object.keys(rutCounts).length}`);

    // Mostrar conteo por RUT
    console.log('\n📊 Conteo por RUT:');
    Object.entries(rutCounts).forEach(([rut, count]) => {
      console.log(`   ${rut}: ${count} registros`);
    });

    // 3. Analizar por tipo de entrada/salida
    console.log('\n3️⃣ Analizando por tipo de entrada/salida...');
    
    const tipoCounts = {};
    entradasalidaData.forEach(registro => {
      const tipo = registro.i_o || 'SIN_TIPO';
      if (!tipoCounts[tipo]) {
        tipoCounts[tipo] = 0;
      }
      tipoCounts[tipo]++;
    });

    console.log('📊 Conteo por tipo:');
    Object.entries(tipoCounts).forEach(([tipo, count]) => {
      console.log(`   ${tipo}: ${count} registros`);
    });

    // 4. Mostrar muestra de registros
    console.log('\n4️⃣ Muestra de registros:');
    
    entradasalidaData.slice(0, 10).forEach((registro, index) => {
      console.log(`\n   Registro ${index + 1}:`);
      console.log(`     ID: ${registro.id}`);
      console.log(`     RUT: ${registro.rut || 'SIN_RUT'}`);
      console.log(`     Tipo: ${registro.i_o || 'SIN_TIPO'}`);
      console.log(`     Fecha: ${registro.fecha || 'SIN_FECHA'}`);
      console.log(`     Nombre: ${registro.nombre || 'SIN_NOMBRE'}`);
      console.log(`     Apellido: ${registro.apellido || 'SIN_APELLIDO'}`);
    });

    // 5. Verificar visitas existentes
    console.log('\n5️⃣ Verificando visitas existentes...');
    
    const { data: visitasData, error: errorVisitas } = await supabase
      .from('visitas')
      .select('*')
      .order('created_at', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas:', errorVisitas);
      return;
    }

    console.log(`📊 Total visitas: ${visitasData?.length || 0}`);

    // Analizar documentos en visitas
    const documentosVisitas = visitasData
      ?.map(v => v.documento_visitante)
      .filter(doc => doc && doc.trim() !== '') || [];

    const documentosUnicosVisitas = [...new Set(documentosVisitas)];
    console.log(`📊 Documentos únicos en visitas: ${documentosUnicosVisitas.length}`);

    // 6. Identificar qué RUTs de entradasalida no están en visitas
    const rutsEntradasalida = Object.keys(rutCounts);
    const rutsFaltantes = rutsEntradasalida.filter(rut => 
      !documentosUnicosVisitas.includes(rut)
    );

    console.log(`📊 RUTs de entradasalida: ${rutsEntradasalida.length}`);
    console.log(`📊 RUTs en visitas: ${documentosUnicosVisitas.length}`);
    console.log(`📊 RUTs faltantes: ${rutsFaltantes.length}`);

    if (rutsFaltantes.length > 0) {
      console.log('\n📊 RUTs faltantes en visitas:');
      rutsFaltantes.forEach(rut => {
        console.log(`   ${rut}`);
      });
    }

    // 7. Calcular porcentaje real de sincronización
    const porcentajeSincronizacion = rutsEntradasalida.length > 0 
      ? Math.round((documentosUnicosVisitas.length / rutsEntradasalida.length) * 100)
      : 0;

    console.log(`\n📊 Porcentaje de sincronización: ${porcentajeSincronizacion}%`);

    // 8. Mostrar muestra de visitas
    console.log('\n6️⃣ Muestra de visitas:');
    
    visitasData.slice(0, 5).forEach((visita, index) => {
      console.log(`\n   Visita ${index + 1}:`);
      console.log(`     ID: ${visita.id}`);
      console.log(`     Nombre: ${visita.nombre_visitante}`);
      console.log(`     Documento: ${visita.documento_visitante}`);
      console.log(`     Estado: ${visita.estado}`);
      console.log(`     Fecha: ${visita.fecha_visita}`);
    });

    console.log('\n✅ Análisis completado');

  } catch (error) {
    console.error('❌ Error en análisis:', error);
  }
}

// Exportar función
module.exports = {
  analizarEntradasalidaDetallado
};

// Si se ejecuta directamente
if (require.main === module) {
  analizarEntradasalidaDetallado();
}
