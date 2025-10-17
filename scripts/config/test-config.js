/**
 * Test Configuration
 * 
 * Configuración para diferentes entornos de testing
 */

const configs = {
  development: {
    baseUrl: 'http://localhost:3000',
    headless: false,
    timeout: 60000,
    viewports: [
      { name: 'mobile-xs', width: 375, height: 667 },
      { name: 'mobile-sm', width: 414, height: 896 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1920, height: 1080 }
    ],
    components: [
      { name: 'Layout', url: '/login', selector: '[data-testid="main-layout"]' },
      { name: 'Sidebar', url: '/login', selector: '[data-testid="sidebar"]' },
      { name: 'Navbar', url: '/login', selector: '[data-testid="navbar"]' },
      { name: 'UsuariosTable', url: '/login', selector: '[data-testid="usuarios-table"]' },
      { name: 'VisitasExternasTable', url: '/login', selector: '[data-testid="visitas-table"]' },
      { name: 'UsuarioForm', url: '/login', selector: '[data-testid="usuario-form"]' },
      { name: 'VisitaExternaForm', url: '/login', selector: '[data-testid="visita-form"]' }
    ]
  },
  
  staging: {
    baseUrl: 'https://staging.controlacceso.com',
    headless: true,
    timeout: 45000,
    viewports: [
      { name: 'mobile-xs', width: 375, height: 667 },
      { name: 'mobile-sm', width: 414, height: 896 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1920, height: 1080 }
    ],
    components: [
      { name: 'Layout', url: '/dashboard', selector: '[data-testid="main-layout"]' },
      { name: 'Sidebar', url: '/dashboard', selector: '[data-testid="sidebar"]' },
      { name: 'Navbar', url: '/dashboard', selector: '[data-testid="navbar"]' },
      { name: 'UsuariosTable', url: '/usuarios', selector: '[data-testid="usuarios-table"]' },
      { name: 'VisitasExternasTable', url: '/visitas-externas', selector: '[data-testid="visitas-table"]' }
    ]
  },
  
  production: {
    baseUrl: 'https://controlacceso.com',
    headless: true,
    timeout: 60000,
    viewports: [
      { name: 'mobile-xs', width: 375, height: 667 },
      { name: 'mobile-sm', width: 414, height: 896 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1920, height: 1080 }
    ],
    components: [
      { name: 'Layout', url: '/dashboard', selector: '[data-testid="main-layout"]' },
      { name: 'Sidebar', url: '/dashboard', selector: '[data-testid="sidebar"]' },
      { name: 'Navbar', url: '/dashboard', selector: '[data-testid="navbar"]' }
    ]
  },
  
  ci: {
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    headless: true,
    timeout: 30000,
    viewports: [
      { name: 'mobile', width: 375, height: 667 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1920, height: 1080 }
    ],
    components: [
      { name: 'Layout', url: '/dashboard', selector: '[data-testid="main-layout"]' },
      { name: 'Sidebar', url: '/dashboard', selector: '[data-testid="sidebar"]' },
      { name: 'Navbar', url: '/dashboard', selector: '[data-testid="navbar"]' }
    ]
  }
};

/**
 * Obtener configuración para un entorno específico
 */
function getConfig(environment = 'development') {
  const config = configs[environment];
  if (!config) {
    throw new Error(`Unknown environment: ${environment}`);
  }
  
  return {
    ...config,
    environment,
    outputDir: `test-results/${environment}`,
    screenshotsDir: `test-results/${environment}/screenshots`,
    reportsDir: `test-results/${environment}/reports`
  };
}

/**
 * Obtener configuración basada en variables de entorno
 */
function getConfigFromEnv() {
  const environment = process.env.NODE_ENV || 'development';
  const config = getConfig(environment);
  
  // Override con variables de entorno
  if (process.env.BASE_URL) {
    config.baseUrl = process.env.BASE_URL;
  }
  
  if (process.env.HEADLESS !== undefined) {
    config.headless = process.env.HEADLESS === 'true';
  }
  
  if (process.env.TIMEOUT) {
    config.timeout = parseInt(process.env.TIMEOUT);
  }
  
  return config;
}

module.exports = {
  getConfig,
  getConfigFromEnv,
  configs
};
