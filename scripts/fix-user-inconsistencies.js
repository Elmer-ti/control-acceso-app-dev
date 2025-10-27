#!/usr/bin/env node

/**
 * Script para corregir inconsistencias en usuarios
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Variables de entorno faltantes');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixInconsistencies() {
  console.log('🔧 Corrigiendo inconsistencias en usuarios...\n');

  try {
    // Buscar usuarios con inconsistencias
    const { data: inconsistentUsers, error: findError } = await supabase
      .from('usuarios')
      .select('id, username, email, estado, is_active')
      .or('and(is_active.eq.true,estado.eq.inactivo),and(is_active.eq.false,estado.eq.activo)');

    if (findError) {
      console.error('❌ Error buscando inconsistencias:', findError);
      return;
    }

    if (!inconsistentUsers || inconsistentUsers.length === 0) {
      console.log('✅ No hay inconsistencias que corregir');
      return;
    }

    console.log(`🔍 Encontradas ${inconsistentUsers.length} inconsistencias:`);
    inconsistentUsers.forEach(user => {
      console.log(`   - ID: ${user.id}, Usuario: ${user.username}`);
      console.log(`     is_active: ${user.is_active}, estado: ${user.estado}`);
    });
    console.log('');

    // Corregir cada inconsistencia
    for (const user of inconsistentUsers) {
      console.log(`🔧 Corrigiendo usuario ${user.username} (ID: ${user.id})...`);
      
      let updateData;
      if (user.is_active && user.estado === 'inactivo') {
        // Usuario marcado como inactivo pero is_active=true -> corregir a is_active=false
        updateData = { is_active: false };
        console.log(`   → Cambiando is_active de true a false`);
      } else if (!user.is_active && user.estado === 'activo') {
        // Usuario marcado como activo pero is_active=false -> corregir a is_active=true
        updateData = { is_active: true };
        console.log(`   → Cambiando is_active de false a true`);
      }

      if (updateData) {
        const { error: updateError } = await supabase
          .from('usuarios')
          .update({
            ...updateData,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);

        if (updateError) {
          console.error(`   ❌ Error actualizando usuario ${user.username}:`, updateError);
        } else {
          console.log(`   ✅ Usuario ${user.username} corregido exitosamente`);
        }
      }
    }

    console.log('\n🔍 Verificando correcciones...');
    
    // Verificar que no quedan inconsistencias
    const { data: remainingInconsistencies } = await supabase
      .from('usuarios')
      .select('id, username, estado, is_active')
      .or('and(is_active.eq.true,estado.eq.inactivo),and(is_active.eq.false,estado.eq.activo)');

    if (!remainingInconsistencies || remainingInconsistencies.length === 0) {
      console.log('✅ Todas las inconsistencias han sido corregidas');
    } else {
      console.log(`⚠️  Aún quedan ${remainingInconsistencies.length} inconsistencias`);
    }

    // Mostrar estado final
    const { data: allUsers } = await supabase
      .from('usuarios')
      .select('id, username, estado, is_active')
      .order('id');

    console.log('\n📊 Estado final de usuarios:');
    allUsers?.forEach(user => {
      const status = user.is_active ? '✅ ACTIVO' : '❌ INACTIVO';
      const estado = user.estado === 'activo' ? '🟢 activo' : '🔴 inactivo';
      console.log(`   ID: ${user.id}, Usuario: ${user.username}, ${status}, ${estado}`);
    });

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar corrección
fixInconsistencies().then(() => {
  console.log('\n🏁 Corrección completada');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error ejecutando corrección:', error);
  process.exit(1);
});

