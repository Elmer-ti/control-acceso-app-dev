const { Sequelize } = require('sequelize');
require('dotenv').config();

// Configuración de la base de datos
// Soporta tanto DATABASE_URL (para servicios como Render, Railway, Neon)
// como variables individuales (para desarrollo local)

let sequelize;

if (process.env.DATABASE_URL) {
  // Usar DATABASE_URL si está disponible (producción)
  console.log('📡 Conectando usando DATABASE_URL...');
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    },
    define: {
      timestamps: true,
      underscored: true,
      freezeTableName: true
    },
    dialectOptions: {
      ssl: process.env.NODE_ENV === 'production' ? {
        require: true,
        rejectUnauthorized: false
      } : false
    }
  });
} else {
  // Usar variables individuales (desarrollo local)
  console.log('📡 Conectando usando variables individuales...');
  sequelize = new Sequelize(
    process.env.DB_NAME || 'control_acc_DB',
    process.env.DB_USER || 'admin',
    process.env.DB_PASSWORD || 'password123',
    {
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      dialect: 'postgres',
      logging: process.env.NODE_ENV === 'development' ? console.log : false,
      pool: {
        max: 5,
        min: 0,
        acquire: 30000,
        idle: 10000
      },
      define: {
        timestamps: true,
        underscored: true,
        freezeTableName: true
      },
      dialectOptions: {
        ssl: process.env.DB_SSL === 'true' ? {
          require: true,
          rejectUnauthorized: false
        } : false
      }
    }
  );
}

// Función para probar la conexión
const testConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexión a la base de datos establecida correctamente.');
    return true;
  } catch (error) {
    console.error('❌ Error conectando a la base de datos:', error);
    return false;
  }
};

// Función para sincronizar modelos
const syncDatabase = async (force = false) => {
  try {
    if (force) {
      await sequelize.sync({ force: true });
      console.log('🔄 Base de datos sincronizada (force: true)');
    } else {
      // Solo crear tablas si no existen, no alterar las existentes
      await sequelize.sync({ alter: false });
      console.log('🔄 Base de datos sincronizada (alter: false)');
    }
    return true;
  } catch (error) {
    console.error('❌ Error sincronizando la base de datos:', error);
    return false;
  }
};

// Función para cerrar la conexión
const closeConnection = async () => {
  try {
    await sequelize.close();
    console.log('🔌 Conexión a la base de datos cerrada.');
  } catch (error) {
    console.error('❌ Error cerrando la conexión:', error);
  }
};

module.exports = {
  sequelize,
  testConnection,
  syncDatabase,
  closeConnection
};




