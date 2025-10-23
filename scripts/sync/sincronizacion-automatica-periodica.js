
    // Script de sincronización automática
    // Se ejecuta cada 5 minutos para sincronizar nuevos datos
    
    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient('https://dokosvvtuzfggidilycs.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRva29zdnZ0dXpmZ2dpZGlseWNzIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDE5NTMwNSwiZXhwIjoyMDc1NzcxMzA1fQ.85N_D_0NV4H794gv0mBPIdgM9nixR4FHtdk2MvsPR_s');
    
    async function sincronizarAutomaticamente() {
      console.log('🔄 Ejecutando sincronización automática...');
      
      try {
        // Obtener entradas recientes (últimos 10 minutos)
        const hace10Minutos = new Date(Date.now() - 10 * 60 * 1000).toISOString();
        
        const { data: entradasRecientes, error: errorEntradas } = await supabase
          .from('entradasalida')
          .select('*')
          .gte('created_at', hace10Minutos);
          
        if (errorEntradas) {
          console.error('❌ Error obteniendo entradas recientes:', errorEntradas);
          return;
        }
        
        if (!entradasRecientes || entradasRecientes.length === 0) {
          console.log('✅ No hay entradas nuevas para sincronizar');
          return;
        }
        
        console.log(`📊 Entradas recientes encontradas: ${entradasRecientes.length}`);
        
        // Sincronizar cada entrada
        for (const entrada of entradasRecientes) {
          if (entrada.rut && entrada.rut !== '') {
            // Verificar si ya existe en visitas
            const { data: visitaExistente } = await supabase
              .from('visitas')
              .select('id')
              .eq('documento_visitante', entrada.rut)
              .single();
              
            if (!visitaExistente) {
              // Crear nueva visita
              const fechaParte = entrada.fecha.split('T')[0];
              const horaParte = entrada.fecha.split('T')[1]?.split('.')[0]?.substring(0, 5) || '00:00';
              
              const { error: errorCreacion } = await supabase
                .from('visitas')
                .insert({
                  residente_id: 1,
                  nombre_visitante: 'Visitante',
                  documento_visitante: entrada.rut,
                  tipo_documento: 'RUN',
                  telefono_visitante: '',
                  fecha_visita: fechaParte,
                  hora_entrada: horaParte,
                  estado: 'programada',
                  observaciones: `Sincronizado automáticamente desde entradasalida - ID: ${entrada.id}`,
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString()
                });
                
              if (errorCreacion) {
                console.error(`❌ Error creando visita para RUT ${entrada.rut}:`, errorCreacion);
              } else {
                console.log(`✅ Visita creada para RUT ${entrada.rut}`);
              }
            }
          }
        }
        
        console.log('✅ Sincronización automática completada');
        
      } catch (error) {
        console.error('❌ Error en sincronización automática:', error);
      }
    }
    
    // Ejecutar sincronización
    sincronizarAutomaticamente();
    