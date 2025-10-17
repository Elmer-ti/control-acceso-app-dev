#!/usr/bin/env node

/**
 * Responsive Testing Script - ControlAcceso V2
 * 
 * Este script automatiza las pruebas de responsividad para todos los componentes
 * y genera reportes detallados con errores capturados.
 */

const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

// Configuración de testing
const CONFIG = {
  baseUrl: 'http://localhost:3000',
  viewports: [
    { name: 'mobile-xs', width: 375, height: 667 },   // iPhone SE
    { name: 'mobile-sm', width: 414, height: 896 },   // iPhone 11 Pro Max
    { name: 'mobile-md', width: 390, height: 844 },   // iPhone 12 Pro
    { name: 'tablet', width: 768, height: 1024 },     // iPad
    { name: 'tablet-lg', width: 1024, height: 1366 }, // iPad Pro
    { name: 'desktop', width: 1920, height: 1080 },   // Desktop
  ],
  components: [
    { name: 'Layout', url: '/login', selector: '[data-testid="main-layout"]' },
    { name: 'Sidebar', url: '/login', selector: '[data-testid="sidebar"]' },
    { name: 'Navbar', url: '/login', selector: '[data-testid="navbar"]' },
    { name: 'UsuariosTable', url: '/login', selector: '[data-testid="usuarios-table"]' },
    { name: 'VisitasExternasTable', url: '/login', selector: '[data-testid="visitas-table"]' },
    { name: 'UsuarioForm', url: '/login', selector: '[data-testid="usuario-form"]' },
    { name: 'VisitaExternaForm', url: '/login', selector: '[data-testid="visita-form"]' },
  ],
  thresholds: {
    performance: 2000, // 2 segundos
    accessibility: 90,  // 90% score
    bestPractices: 80, // 80% score
    seo: 80,           // 80% score
  }
};

class ResponsiveTester {
  constructor() {
    this.browser = null;
    this.results = [];
    this.errors = [];
    this.startTime = Date.now();
  }

  async init() {
    console.log('🚀 Iniciando Responsive Testing...');
    this.browser = await puppeteer.launch({
      headless: false, // Para debugging visual
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: null
    });
  }

  async testComponent(component, viewport) {
    const page = await this.browser.newPage();
    
    try {
      // Configurar viewport
      await page.setViewport({
        width: viewport.width,
        height: viewport.height,
        deviceScaleFactor: 1
      });

      // Navegar a la página
      const url = `${CONFIG.baseUrl}${component.url}`;
      console.log(`📱 Testing ${component.name} en ${viewport.name} (${viewport.width}x${viewport.height})`);
      
      await page.goto(url, { 
        waitUntil: 'networkidle0',
        timeout: 30000 
      });

      // Esperar a que el componente se cargue
      await page.waitForSelector(component.selector, { timeout: 30000 });

      // Capturar métricas de responsividad
      const metrics = await this.captureResponsiveMetrics(page, component, viewport);
      
      // Capturar errores de consola
      const consoleErrors = await this.captureConsoleErrors(page);
      
      // Capturar errores de layout
      const layoutErrors = await this.captureLayoutErrors(page, component);
      
      // Capturar screenshots
      const screenshot = await page.screenshot({
        fullPage: true,
        type: 'png'
      });

      return {
        component: component.name,
        viewport: viewport.name,
        dimensions: { width: viewport.width, height: viewport.height },
        metrics,
        errors: [...consoleErrors, ...layoutErrors],
        screenshot,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error(`❌ Error testing ${component.name} en ${viewport.name}:`, error.message);
      return {
        component: component.name,
        viewport: viewport.name,
        dimensions: { width: viewport.width, height: viewport.height },
        metrics: null,
        errors: [{ type: 'test-error', message: error.message, stack: error.stack }],
        screenshot: null,
        timestamp: new Date().toISOString()
      };
    } finally {
      await page.close();
    }
  }

  async captureResponsiveMetrics(page, component, viewport) {
    return await page.evaluate((selector) => {
      const element = document.querySelector(selector);
      if (!element) return null;

      const rect = element.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(element);
      
      return {
        // Dimensiones
        width: rect.width,
        height: rect.height,
        top: rect.top,
        left: rect.left,
        
        // Visibilidad
        isVisible: rect.width > 0 && rect.height > 0,
        isInViewport: rect.top >= 0 && rect.left >= 0 && 
                     rect.bottom <= window.innerHeight && 
                     rect.right <= window.innerWidth,
        
        // Overflow
        hasHorizontalOverflow: element.scrollWidth > element.clientWidth,
        hasVerticalOverflow: element.scrollHeight > element.clientHeight,
        
        // Estilos responsivos
        display: computedStyle.display,
        flexDirection: computedStyle.flexDirection,
        flexWrap: computedStyle.flexWrap,
        gridTemplateColumns: computedStyle.gridTemplateColumns,
        
        // Tamaños de texto
        fontSize: computedStyle.fontSize,
        lineHeight: computedStyle.lineHeight,
        
        // Espaciado
        padding: {
          top: computedStyle.paddingTop,
          right: computedStyle.paddingRight,
          bottom: computedStyle.paddingBottom,
          left: computedStyle.paddingLeft
        },
        margin: {
          top: computedStyle.marginTop,
          right: computedStyle.marginRight,
          bottom: computedStyle.marginBottom,
          left: computedStyle.marginLeft
        },
        
        // Breakpoints detectados
        breakpoint: window.innerWidth < 600 ? 'mobile' : 
                   window.innerWidth < 960 ? 'tablet' : 'desktop'
      };
    }, component.selector);
  }

  async captureConsoleErrors(page) {
    const errors = [];
    
    page.on('console', msg => {
      if (msg.type() === 'error') {
        errors.push({
          type: 'console-error',
          message: msg.text(),
          timestamp: new Date().toISOString()
        });
      }
    });

    page.on('pageerror', error => {
      errors.push({
        type: 'page-error',
        message: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
      });
    });

    return errors;
  }

  async captureLayoutErrors(page, component) {
    return await page.evaluate((selector) => {
      const errors = [];
      const element = document.querySelector(selector);
      
      if (!element) {
        errors.push({
          type: 'layout-error',
          message: `Component not found: ${selector}`,
          severity: 'high'
        });
        return errors;
      }

      const rect = element.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(element);

      // Verificar si el elemento es visible
      if (rect.width === 0 || rect.height === 0) {
        errors.push({
          type: 'layout-error',
          message: 'Element has zero dimensions',
          severity: 'high',
          element: selector
        });
      }

      // Verificar overflow horizontal
      if (element.scrollWidth > element.clientWidth) {
        errors.push({
          type: 'layout-error',
          message: 'Horizontal overflow detected',
          severity: 'medium',
          element: selector,
          details: {
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
            overflow: element.scrollWidth - element.clientWidth
          }
        });
      }

      // Verificar si el elemento está fuera del viewport
      if (rect.bottom < 0 || rect.top > window.innerHeight || 
          rect.right < 0 || rect.left > window.innerWidth) {
        errors.push({
          type: 'layout-error',
          message: 'Element is outside viewport',
          severity: 'high',
          element: selector,
          details: {
            rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
            viewport: { width: window.innerWidth, height: window.innerHeight }
          }
        });
      }

      // Verificar tamaños de texto muy pequeños en móviles
      if (window.innerWidth < 768) {
        const fontSize = parseFloat(computedStyle.fontSize);
        if (fontSize < 12) {
          errors.push({
            type: 'layout-error',
            message: 'Font size too small for mobile',
            severity: 'medium',
            element: selector,
            details: { fontSize }
          });
        }
      }

      // Verificar elementos táctiles muy pequeños
      const touchElements = element.querySelectorAll('button, a, input, select, textarea');
      touchElements.forEach((el, index) => {
        const elRect = el.getBoundingClientRect();
        if (elRect.width < 44 || elRect.height < 44) {
          errors.push({
            type: 'layout-error',
            message: 'Touch target too small',
            severity: 'medium',
            element: `${selector} > element[${index}]`,
            details: {
              width: elRect.width,
              height: elRect.height,
              minSize: 44
            }
          });
        }
      });

      return errors;
    }, component.selector);
  }

  async runAllTests() {
    console.log('🧪 Ejecutando todas las pruebas de responsividad...');
    
    for (const component of CONFIG.components) {
      for (const viewport of CONFIG.viewports) {
        const result = await this.testComponent(component, viewport);
        this.results.push(result);
        
        // Guardar screenshot
        if (result.screenshot) {
          const screenshotPath = `screenshots/${component.name}-${viewport.name}.png`;
          await this.saveScreenshot(result.screenshot, screenshotPath);
        }
        
        // Pequeña pausa entre tests
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  async saveScreenshot(screenshot, filePath) {
    try {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, screenshot);
    } catch (error) {
      console.error('Error saving screenshot:', error);
    }
  }

  generateReport() {
    const endTime = Date.now();
    const duration = endTime - this.startTime;
    
    const report = {
      summary: {
        totalTests: this.results.length,
        passedTests: this.results.filter(r => r.errors.length === 0).length,
        failedTests: this.results.filter(r => r.errors.length > 0).length,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString()
      },
      results: this.results,
      errors: this.results.flatMap(r => r.errors),
      recommendations: this.generateRecommendations()
    };

    return report;
  }

  generateRecommendations() {
    const recommendations = [];
    const errors = this.results.flatMap(r => r.errors);
    
    // Análisis de errores comunes
    const errorTypes = errors.reduce((acc, error) => {
      acc[error.type] = (acc[error.type] || 0) + 1;
      return acc;
    }, {});

    if (errorTypes['layout-error']) {
      recommendations.push({
        type: 'layout',
        priority: 'high',
        message: 'Se detectaron errores de layout. Revisar dimensiones y posicionamiento de elementos.',
        count: errorTypes['layout-error']
      });
    }

    if (errorTypes['console-error']) {
      recommendations.push({
        type: 'javascript',
        priority: 'medium',
        message: 'Se detectaron errores de JavaScript. Revisar la consola del navegador.',
        count: errorTypes['console-error']
      });
    }

    // Análisis de métricas
    const mobileResults = this.results.filter(r => r.viewport.includes('mobile'));
    const mobileOverflow = mobileResults.filter(r => 
      r.metrics && (r.metrics.hasHorizontalOverflow || r.metrics.hasVerticalOverflow)
    );

    if (mobileOverflow.length > 0) {
      recommendations.push({
        type: 'responsive',
        priority: 'high',
        message: 'Se detectó overflow en dispositivos móviles. Implementar scroll horizontal o rediseñar componentes.',
        count: mobileOverflow.length
      });
    }

    return recommendations;
  }

  async saveReport(report) {
    const reportPath = `reports/responsive-test-report-${Date.now()}.json`;
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    
    // Generar reporte HTML
    await this.generateHTMLReport(report, `reports/responsive-test-report-${Date.now()}.html`);
    
    console.log(`📊 Reporte guardado en: ${reportPath}`);
    return reportPath;
  }

  async generateHTMLReport(report, filePath) {
    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Responsive Test Report - ControlAcceso V2</title>
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; padding: 30px; }
        .metric { background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; }
        .metric-value { font-size: 2em; font-weight: bold; color: #667eea; }
        .metric-label { color: #666; margin-top: 5px; }
        .results { padding: 30px; }
        .result-item { border: 1px solid #e0e0e0; border-radius: 8px; margin-bottom: 20px; overflow: hidden; }
        .result-header { background: #f8f9fa; padding: 15px; border-bottom: 1px solid #e0e0e0; display: flex; justify-content: space-between; align-items: center; }
        .result-content { padding: 20px; }
        .error { background: #fff5f5; border-left: 4px solid #e53e3e; padding: 10px; margin: 10px 0; border-radius: 4px; }
        .warning { background: #fffbf0; border-left: 4px solid #f6ad55; padding: 10px; margin: 10px 0; border-radius: 4px; }
        .success { background: #f0fff4; border-left: 4px solid #68d391; padding: 10px; margin: 10px 0; border-radius: 4px; }
        .status-pass { color: #38a169; font-weight: bold; }
        .status-fail { color: #e53e3e; font-weight: bold; }
        .recommendations { background: #f8f9fa; padding: 30px; border-top: 1px solid #e0e0e0; }
        .recommendation { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #667eea; }
        .screenshot { max-width: 100%; height: auto; border-radius: 8px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📱 Responsive Test Report</h1>
            <p>ControlAcceso V2 - ${new Date().toLocaleDateString()}</p>
        </div>
        
        <div class="summary">
            <div class="metric">
                <div class="metric-value">${report.summary.totalTests}</div>
                <div class="metric-label">Total Tests</div>
            </div>
            <div class="metric">
                <div class="metric-value" style="color: #38a169;">${report.summary.passedTests}</div>
                <div class="metric-label">Passed</div>
            </div>
            <div class="metric">
                <div class="metric-value" style="color: #e53e3e;">${report.summary.failedTests}</div>
                <div class="metric-label">Failed</div>
            </div>
            <div class="metric">
                <div class="metric-value">${Math.round(report.summary.duration / 1000)}s</div>
                <div class="metric-label">Duration</div>
            </div>
        </div>
        
        <div class="results">
            <h2>📊 Test Results</h2>
            ${report.results.map(result => `
                <div class="result-item">
                    <div class="result-header">
                        <h3>${result.component} - ${result.viewport}</h3>
                        <span class="${result.errors.length === 0 ? 'status-pass' : 'status-fail'}">
                            ${result.errors.length === 0 ? '✅ PASS' : '❌ FAIL'}
                        </span>
                    </div>
                    <div class="result-content">
                        ${result.metrics ? `
                            <p><strong>Dimensions:</strong> ${result.metrics.width}x${result.metrics.height}px</p>
                            <p><strong>Visible:</strong> ${result.metrics.isVisible ? 'Yes' : 'No'}</p>
                            <p><strong>Overflow:</strong> ${result.metrics.hasHorizontalOverflow ? 'Horizontal' : result.metrics.hasVerticalOverflow ? 'Vertical' : 'None'}</p>
                        ` : '<p>Metrics not available</p>'}
                        
                        ${result.errors.length > 0 ? `
                            <h4>Errors:</h4>
                            ${result.errors.map(error => `
                                <div class="error">
                                    <strong>${error.type}:</strong> ${error.message}
                                    ${error.details ? `<br><small>Details: ${JSON.stringify(error.details)}</small>` : ''}
                                </div>
                            `).join('')}
                        ` : '<div class="success">No errors detected</div>'}
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="recommendations">
            <h2>💡 Recommendations</h2>
            ${report.recommendations.map(rec => `
                <div class="recommendation">
                    <h4>${rec.type.toUpperCase()} - Priority: ${rec.priority}</h4>
                    <p>${rec.message}</p>
                    <small>Affected: ${rec.count} items</small>
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>`;

    await fs.writeFile(filePath, html);
    console.log(`📄 HTML Report generated: ${filePath}`);
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async run() {
    try {
      await this.init();
      await this.runAllTests();
      
      const report = this.generateReport();
      const reportPath = await this.saveReport(report);
      
      console.log('\n🎉 Testing completado!');
      console.log(`📊 Total tests: ${report.summary.totalTests}`);
      console.log(`✅ Passed: ${report.summary.passedTests}`);
      console.log(`❌ Failed: ${report.summary.failedTests}`);
      console.log(`⏱️  Duration: ${Math.round(report.summary.duration / 1000)}s`);
      console.log(`📄 Report: ${reportPath}`);
      
      return report;
    } catch (error) {
      console.error('❌ Error during testing:', error);
      throw error;
    } finally {
      await this.cleanup();
    }
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  const tester = new ResponsiveTester();
  tester.run().catch(console.error);
}

module.exports = ResponsiveTester;
