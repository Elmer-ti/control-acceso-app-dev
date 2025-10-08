// Script para crear usuario administrador con contraseña correcta
const bcrypt = require('bcryptjs');

async function crearHash() {
  const password = 'admin123';
  const hash = await bcrypt.hash(password, 10);
  console.log('Hash de la contraseña:', hash);
  
  // También vamos a probar que funciona
  const esValida = await bcrypt.compare(password, hash);
  console.log('Verificación:', esValida ? 'CORRECTA' : 'INCORRECTA');
}

crearHash();


