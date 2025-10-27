#!/usr/bin/env node

/**
 * Script para probar la consulta exacta que hace el frontend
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

async function testFrontendQuery() {
  console.log('🔍 Probando consulta exacta del frontend...\n');

  try {
    // Simular exactamente la consulta que hace getUsers en el servicio
    const query = supabase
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
      .order('created_at', { ascending: false })
      .range(0, 9); // Primera página con límite 10

    const { data: users, error, count } = await query;

    if (error) {
      console.error('❌ Error en consulta frontend:', error);
      return;
    }

    console.log('✅ Consulta frontend exitosa:');
    console.log(`   Total usuarios activos: ${count}`);
    console.log(`   Usuarios en esta página: ${users?.length || 0}`);
    console.log('');

    if (users && users.length > 0) {
      console.log('📋 Usuarios encontrados:');
      users.forEach(user => {
        console.log(`   - ID: ${user.id}, Usuario: ${user.username}, Email: ${user.email}`);
        console.log(`     Estado: ${user.estado}, Activo: ${user.is_active || 'N/A'}`);
        console.log(`     Rol: ${user.roles?.nombre || 'N/A'}, Perfil: ${user.perfiles?.nombre || 'N/A'}`);
        console.log('');
      });
    } else {
      console.log('ℹ️  No se encontraron usuarios activos');
    }

    // Verificar usuarios inactivos para comparar
    console.log('🔍 Verificando usuarios inactivos para comparar...');
    const { data: inactiveUsers } = await supabase
      .from('usuarios')
      .select('id, username, email, estado, is_active, updated_at')
      .eq('is_active', false)
      .order('updated_at', { ascending: false });

    if (inactiveUsers && inactiveUsers.length > 0) {
      console.log(`📊 Usuarios inactivos encontrados: ${inactiveUsers.length}`);
      inactiveUsers.forEach(user => {
        console.log(`   - ID: ${user.id}, Usuario: ${user.username}, Email: ${user.email}`);
        console.log(`     Estado: ${user.estado}, Actualizado: ${user.updated_at}`);
      });
    } else {
      console.log('ℹ️  No hay usuarios inactivos');
    }

  } catch (error) {
    console.error('❌ Error general:', error);
  }
}

// Ejecutar prueba
testFrontendQuery().then(() => {
  console.log('\n🏁 Prueba completada');
  process.exit(0);
}).catch(error => {
  console.error('❌ Error ejecutando prueba:', error);
  process.exit(1);
});

