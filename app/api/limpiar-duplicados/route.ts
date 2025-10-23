/**
 * API Route: Limpiar duplicados en visitas
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/app/lib/supabase';

export async function POST(_request: NextRequest) {
  try {
    console.log('🧹 Iniciando limpieza de duplicados...');
    
    const supabase = supabaseAdmin();

    // 1. Obtener todas las visitas sincronizadas
    const { data: visitasExistentes, error: errorVisitas } = await supabase
      .from('visitas')
      .select('id, documento_visitante, fecha_visita, hora_entrada, observaciones, created_at')
      .ilike('observaciones', '%entradasalida%')
      .order('created_at', { ascending: false });

    if (errorVisitas) {
      console.error('❌ Error obteniendo visitas existentes:', errorVisitas);
      return NextResponse.json({ 
        success: false, 
        message: 'Error obteniendo visitas existentes' 
      }, { status: 500 });
    }

    console.log(`📊 Total visitas sincronizadas: ${visitasExistentes?.length || 0}`);

    // 2. Identificar duplicados por ID de entradasalida
    const duplicadosPorId: { [key: number]: any[] } = {};
    
    visitasExistentes?.forEach(visita => {
      const match = visita.observaciones?.match(/ID: (\d+)/);
      if (match) {
        const idEntradasalida = parseInt(match[1]);
        if (!duplicadosPorId[idEntradasalida]) {
          duplicadosPorId[idEntradasalida] = [];
        }
        duplicadosPorId[idEntradasalida].push(visita);
      }
    });

    // 3. Encontrar IDs con duplicados
    const idsConDuplicados = Object.entries(duplicadosPorId)
      .filter(([, visitas]) => visitas.length > 1)
      .map(([id, visitas]) => ({ id: parseInt(id), visitas }));

    console.log(`📊 IDs con duplicados: ${idsConDuplicados.length}`);
    
    if (idsConDuplicados.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No se encontraron duplicados',
        data: { eliminados: 0 }
      });
    }

    // 4. Eliminar duplicados (mantener solo el más reciente)
    let eliminados = 0;
    
    for (const { id, visitas } of idsConDuplicados) {
      // Ordenar por created_at descendente (más reciente primero)
      const visitasOrdenadas = visitas.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      
      // Mantener solo la primera (más reciente) y eliminar las demás
      const visitasAEliminar = visitasOrdenadas.slice(1);
      
      for (const visita of visitasAEliminar) {
        console.log(`🗑️ Eliminando visita ID ${visita.id} (duplicado de entradasalida ID ${id})`);
        
        const { error: errorDelete } = await supabase
          .from('visitas')
          .delete()
          .eq('id', visita.id);
        
        if (errorDelete) {
          console.error(`❌ Error eliminando visita ${visita.id}:`, errorDelete);
        } else {
          console.log(`✅ Visita ${visita.id} eliminada`);
          eliminados++;
        }
      }
    }
    
    console.log(`✅ Limpieza completada: ${eliminados} duplicados eliminados`);

    return NextResponse.json({
      success: true,
      message: `Limpieza completada: ${eliminados} duplicados eliminados`,
      data: { eliminados }
    });

  } catch (error) {
    console.error('❌ Error en la limpieza:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Error interno del servidor' 
    }, { status: 500 });
  }
}

