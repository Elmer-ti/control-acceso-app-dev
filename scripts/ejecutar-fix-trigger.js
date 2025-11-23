/**
 * Script para llamar al endpoint que aplica el fix del trigger
 * Ejecutar: node scripts/ejecutar-fix-trigger.js
 */

async function ejecutarFix() {
    console.log('\n🔧 APLICANDO FIX DEL TRIGGER\n');
    console.log('='.repeat(60));

    try {
        console.log('\n📡 Llamando al endpoint API...');

        const response = await fetch('http://localhost:3000/api/admin/fix-trigger', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const result = await response.json();

        if (result.success) {
            console.log('\n✅ Trigger actualizado exitosamente!');
            console.log('\n📊 Cambios aplicados:');
            console.log(`   ✅ ENTRADAS: ${result.details.entradas}`);
            console.log(`   ✅ SALIDAS: ${result.details.salidas}`);
            console.log('\n✅ Proceso completado!\n');
        } else {
            console.error('\n❌ Error:', result.error);
            if (result.hint) {
                console.log(`\n💡 ${result.hint}`);
            }
            console.log('\n📝 SOLUCIÓN MANUAL:');
            console.log('   1. Abre Supabase Dashboard → SQL Editor');
            console.log('   2. Copia el contenido de: scripts/database/fix-duplicados-visitas-trigger.sql');
            console.log('   3. Pégalo y ejecuta');
            console.log('');
        }

    } catch (error) {
        console.error('\n❌ Error al conectar con el servidor:', error.message);
        console.log('\n💡 Asegúrate de que el servidor esté corriendo:');
        console.log('   npm run dev');
        console.log('');
    }
}

ejecutarFix();
