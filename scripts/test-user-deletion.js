#!/usr/bin/env node

/**
 * Script para probar la eliminación de usuarios
 * Verifica si el soft delete está funcionando correctamente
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

async function testUserDeletion() {
  console.log('🔍 Probando eliminación de usuarios...\n');

  try {
    // 1. Obtener todos los usuarios (incluyendo inactivos)
    console.log('📊 Obteniendo todos los usuarios...');
    const { data: allUsers, error: allError } = await supabase
      .from('usuarios')
      .select('id, username, email, estado, is_active, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (allError) {
      console.error('❌ Error obteniendo usuarios:', allError);
      return;
    }

    console.log(`✅ Total de usuarios en BD: ${allUsers.length}`);
    
    // Mostrar usuarios activos e inactivos
    const activeUsers = allUsers.filter(u => u.is_active === true);
    const inactiveUsers = allUsers.filter(u => u.is_active === false);
    
    console.log(`   - Activos: ${activeUsers.length}`);
    console.log(`   - Inactivos: ${inactiveUsers.length}\n`);

    // 2. Mostrar usuarios inactivos (eliminados)
    if (inactiveUsers.length > 0) {
      console.log('🗑️  Usuarios eliminados (soft delete):');
      inactiveUsers.forEach(user => {
        console.log(`   - ID: ${user.id}, Usuario: ${user.username}, Email: ${user.email}`);
        console.log(`     Estado: ${user.estado}, Actualizado: ${user.updated_at}`);
      });
      console.log('');
    }

    // 3. Probar eliminación de un usuario activo (si existe)
    if (activeUsers.length > 0) {
      const testUser = activeUsers[0];
      console.log(`🧪 Probando eliminación del usuario: ${testUser.username} (ID: ${testUser.id})`);
      
      const { error: deleteError } = await supabase
        .from('usuarios')
        .update({
          is_active: false,
          estado: 'inactivo',
          updated_at: new Date().toISOString()
        })
        .eq('id', testUser.id);

      if (deleteError) {
        console.error('❌ Error eliminando usuario:', deleteError);
      } else {
        console.log('✅ Usuario eliminado exitosamente (soft delete)');
        
        // Verificar que ya no aparece en usuarios activos
        const { data: activeAfterDelete } = await supabase
          .from('usuarios')
          .select('id, username, is_active, estado')
          .eq('is_active', true);

        const stillActive = activeAfterDelete?.find(u => u.id === testUser.id);
        
        if (stillActive) {
          console.log('❌ PROBLEMA: El usuario sigue apareciendo como activo');
        } else {
          console.log('✅ CORRECTO: El usuario ya no aparece en usuarios activos');
        }
      }
    } else {
      console.log('ℹ️  No hay usuarios activos para probar eliminación');
    }

    // 4. Verificar consulta de usuarios activos (como la usa el frontend)
    console.log('\n🔍 Verificando consulta de usuarios activos (como frontend)...');
    const { data: frontendUsers, error: frontendError } = await supabase
      .from('usuarios')
      .select(`
        id,
        uuid,
        nombre,
        apellido,
        email,
        username,
        rol_id,
        perfil_id,
        estado,
        telefono,
        direccion,
        foto_perfil,
        ultimo_acceso,
        created_at,
        updated_at,
        created_by,
        updated_by,
        roles!usuarios_rol_id_fkey(
          id,
          nombre,
          descripcion,
          nivel_acceso,
          color,
          icono
        ),
        perfiles!usuarios_perfil_id_fkey(
          id,
          nombre,
          descripcion,
          permisos,
          nivel_seguridad,
          color,
          icono
        )
      `, { count: 'exact' })
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (frontendError) {
      console.error('❌ Error en consulta frontend:', frontendError);
    } else {
      console.log(`✅ Usuarios activos para frontend: ${frontendUsers?.length || 0}`);
      console.log(`   Total en BD: ${frontendUsers?.length || 0}`);
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar prueba
testUserDeletion().then(() => {
  console.log('\n🏁 Prueba completada');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error ejecutando prueba:', error);
  process.exit(1);
});

