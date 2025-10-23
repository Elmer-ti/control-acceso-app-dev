/**
 * Script para verificar los datos reales de las entregas
 * Sistema de Control de Acceso V2
 */

const { createClient } = require('@supabase/supabase-js');

// Configuración de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dokosvvtuzfggidilycs.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verificarDatosEntregas() {
  console.log('🔍 Verificando datos reales de las entregas...\n');

  try {
    // PASO 1: Obtener todas las entregas
    console.log('📊 PASO 1: Obteniendo todas las entregas...');
    const { data: entregas, error: errorEntregas } = await supabase
      .from('entregas_servicios')
      .select('*')
      .order('created_at', { ascending: false });

    if (errorEntregas) {
      console.error('❌ Error obteniendo entregas:', errorEntregas);
      return;
    }

    console.log(`✅ Total de entregas: ${entregas?.length || 0}\n`);

    // PASO 2: Analizar cada entrega
    console.log('📊 PASO 2: Analizando datos de cada entrega...');
    
    entregas?.forEach((entrega, index) => {
      console.log(`\n--- ENTREGA ${index + 1} ---`);
      console.log(`ID: ${entrega.id}`);
      console.log(`Nombre completo: "${entrega.nombre_completo}"`);
      console.log(`Documento: "${entrega.documento}"`);
      console.log(`Tipo documento: "${entrega.tipo_documento}"`);
      console.log(`Empresa: "${entrega.empresa}"`);
      console.log(`Estado: "${entrega.estado}"`);
      console.log(`Fecha entrada: "${entrega.fecha_entrada}"`);
      console.log(`Hora entrada: "${entrega.hora_entrada}"`);
      console.log(`Fecha salida: "${entrega.fecha_salida}"`);
      console.log(`Hora salida: "${entrega.hora_salida}"`);
      console.log(`Observaciones: "${entrega.observaciones}"`);
      
      // Verificar si el documento es válido
      const documentoValido = entrega.documento && entrega.documento.trim() !== '' && entrega.documento !== 'null';
      console.log(`Documento válido: ${documentoValido ? 'SÍ' : 'NO'}`);
      
      if (!documentoValido) {
        console.log('⚠️  PROBLEMA: Documento inválido o vacío');
      }
    });

    // PASO 3: Estadísticas de documentos
    console.log('\n📊 PASO 3: Estadísticas de documentos...');
    const documentosValidos = entregas?.filter(e => e.documento && e.documento.trim() !== '' && e.documento !== 'null').length || 0;
    const documentosInvalidos = entregas?.filter(e => !e.documento || e.documento.trim() === '' || e.documento === 'null').length || 0;
    
    console.log(`   • Documentos válidos: ${documentosValidos}`);
    console.log(`   • Documentos inválidos: ${documentosInvalidos}`);
    console.log(`   • Total de entregas: ${entregas?.length || 0}`);

    // PASO 4: Verificar documentos específicos
    console.log('\n📊 PASO 4: Verificando documentos específicos...');
    const documentosUnicos = [...new Set(entregas?.map(e => e.documento).filter(d => d && d.trim() !== ''))];
    console.log(`Documentos únicos encontrados: ${documentosUnicos.length}`);
    documentosUnicos.forEach((doc, index) => {
      console.log(`   ${index + 1}. "${doc}"`);
    });

    // PASO 5: Verificar entregas sincronizadas
    console.log('\n📊 PASO 5: Verificando entregas sincronizadas...');
    const entregasSincronizadas = entregas?.filter(e => 
      e.nombre_completo === 'Visitante' && 
      e.observaciones === 'Sincronizado desde entradasalida'
    ) || [];
    
    console.log(`Entregas sincronizadas: ${entregasSincronizadas.length}`);
    if (entregasSincronizadas.length > 0) {
      console.log('📋 Entregas sincronizadas:');
      entregasSincronizadas.forEach((entrega, index) => {
        console.log(`   ${index + 1}. ID: ${entrega.id}, Documento: "${entrega.documento}", Estado: ${entrega.estado}`);
      });
    }

    console.log('\n✅ Verificación de datos completada');

  } catch (error) {
    console.error('❌ Error durante la verificación:', error);
  }
}

// Ejecutar la verificación
verificarDatosEntregas();
