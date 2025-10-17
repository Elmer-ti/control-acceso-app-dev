#!/usr/bin/env node

/**
 * Component-Specific Responsive Testing
 * 
 * Este script se enfoca en testing específico de componentes individuales
 * con métricas detalladas de responsividad.
 */

const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

class ComponentResponsiveTester {
  constructor() {
    this.browser = null;
    this.results = [];
  }

  async init() {
    this.browser = await puppeteer.launch({
      headless: false,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      defaultViewport: null
    });
  }

  async testComponentResponsiveness(componentName, componentConfig) {
    console.log(`🧪 Testing ${componentName} responsiveness...`);
    
    const page = await this.browser.newPage();
    const results = [];

    try {
      for (const viewport of componentConfig.viewports) {
        await page.setViewport({
          width: viewport.width,
          height: viewport.height,
          deviceScaleFactor: 1
        });

        await page.goto(componentConfig.url, { 
          waitUntil: 'networkidle0',
          timeout: 30000 
        });

        // Esperar a que el componente se cargue
        await page.waitForSelector(componentConfig.selector, { timeout: 10000 });

        // Ejecutar tests específicos del componente
        const testResults = await this.runComponentTests(page, componentName, componentConfig, viewport);
        results.push(testResults);

        // Capturar screenshot
        const screenshot = await page.screenshot({
          fullPage: true,
          type: 'png'
        });

        await this.saveScreenshot(screenshot, `${componentName}-${viewport.name}.png`);
      }

    } catch (error) {
      console.error(`❌ Error testing ${componentName}:`, error.message);
      results.push({
        component: componentName,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      await page.close();
    }

    return results;
  }

  async runComponentTests(page, componentName, config, viewport) {
    const tests = {
      'Layout': () => this.testLayoutComponent(page, viewport),
      'Sidebar': () => this.testSidebarComponent(page, viewport),
      'Navbar': () => this.testNavbarComponent(page, viewport),
      'UsuariosTable': () => this.testTableComponent(page, viewport, 'usuarios'),
      'VisitasExternasTable': () => this.testTableComponent(page, viewport, 'visitas'),
      'UsuarioForm': () => this.testFormComponent(page, viewport, 'usuario'),
      'VisitaExternaForm': () => this.testFormComponent(page, viewport, 'visita')
    };

    const testFunction = tests[componentName];
    if (!testFunction) {
      throw new Error(`No test function found for component: ${componentName}`);
    }

    return await testFunction();
  }

  async testLayoutComponent(page, viewport) {
    return await page.evaluate((viewport) => {
      const layout = document.querySelector('[data-testid="main-layout"]');
      if (!layout) return { error: 'Layout not found' };

      const rect = layout.getBoundingClientRect();
      const isResponsive = {
        // Verificar que el layout se adapta al viewport
        fitsViewport: rect.width <= viewport.width && rect.height <= viewport.height,
        
        // Verificar que no hay overflow horizontal
        noHorizontalOverflow: layout.scrollWidth <= layout.clientWidth,
        
        // Verificar que el layout es flexible
        isFlexible: window.getComputedStyle(layout).display === 'flex' || 
                   window.getComputedStyle(layout).display === 'grid',
        
        // Verificar breakpoints
        breakpoint: viewport.width < 600 ? 'mobile' : 
                   viewport.width < 960 ? 'tablet' : 'desktop'
      };

      return {
        component: 'Layout',
        viewport: viewport.name,
        dimensions: { width: rect.width, height: rect.height },
        responsive: isResponsive,
        score: Object.values(isResponsive).filter(Boolean).length / Object.keys(isResponsive).length * 100
      };
    }, viewport);
  }

  async testSidebarComponent(page, viewport) {
    return await page.evaluate((viewport) => {
      const sidebar = document.querySelector('[data-testid="sidebar"]');
      if (!sidebar) return { error: 'Sidebar not found' };

      const rect = sidebar.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(sidebar);
      
      const isResponsive = {
        // En móviles, el sidebar debe ser un drawer
        isDrawerOnMobile: viewport.width < 960 ? 
          computedStyle.position === 'fixed' || computedStyle.position === 'absolute' : true,
        
        // No debe causar overflow horizontal
        noHorizontalOverflow: sidebar.scrollWidth <= sidebar.clientWidth,
        
        // Debe tener ancho apropiado para el viewport
        appropriateWidth: viewport.width < 960 ? 
          rect.width <= viewport.width * 0.8 : rect.width <= 300,
        
        // Debe ser accesible (visible o toggleable)
        isAccessible: rect.width > 0 && rect.height > 0
      };

      return {
        component: 'Sidebar',
        viewport: viewport.name,
        dimensions: { width: rect.width, height: rect.height },
        responsive: isResponsive,
        score: Object.values(isResponsive).filter(Boolean).length / Object.keys(isResponsive).length * 100
      };
    }, viewport);
  }

  async testNavbarComponent(page, viewport) {
    return await page.evaluate((viewport) => {
      const navbar = document.querySelector('[data-testid="navbar"]');
      if (!navbar) return { error: 'Navbar not found' };

      const rect = navbar.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(navbar);
      
      const isResponsive = {
        // Debe estar fijo en la parte superior
        isFixed: computedStyle.position === 'fixed' || computedStyle.position === 'sticky',
        
        // Debe tener altura apropiada
        appropriateHeight: rect.height >= 48 && rect.height <= 80,
        
        // En móviles, el contenido debe ser responsive
        mobileFriendly: viewport.width < 768 ? 
          rect.width <= viewport.width : true,
        
        // No debe causar overflow
        noOverflow: navbar.scrollWidth <= navbar.clientWidth,
        
        // Debe ser accesible
        isAccessible: rect.width > 0 && rect.height > 0
      };

      return {
        component: 'Navbar',
        viewport: viewport.name,
        dimensions: { width: rect.width, height: rect.height },
        responsive: isResponsive,
        score: Object.values(isResponsive).filter(Boolean).length / Object.keys(isResponsive).length * 100
      };
    }, viewport);
  }

  async testTableComponent(page, viewport, tableType) {
    return await page.evaluate((viewport, tableType) => {
      const table = document.querySelector(`[data-testid="${tableType}-table"]`);
      if (!table) return { error: `${tableType} table not found` };

      const rect = table.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(table);
      
      const isResponsive = {
        // En móviles, debe tener scroll horizontal o convertirse a cards
        mobileAdaptation: viewport.width < 768 ? 
          (table.scrollWidth > table.clientWidth ? 'has-scroll' : 'fits-content') : 'desktop',
        
        // No debe causar overflow vertical innecesario
        noVerticalOverflow: table.scrollHeight <= table.clientHeight + 100,
        
        // Las celdas deben tener tamaño apropiado
        appropriateCellSize: () => {
          const cells = table.querySelectorAll('td, th');
          let allCellsAppropriate = true;
          cells.forEach(cell => {
            const cellRect = cell.getBoundingClientRect();
            if (cellRect.width < 50 || cellRect.height < 30) {
              allCellsAppropriate = false;
            }
          });
          return allCellsAppropriate;
        },
        
        // Debe ser legible
        isReadable: computedStyle.fontSize && parseFloat(computedStyle.fontSize) >= 12
      };

      return {
        component: `${tableType}Table`,
        viewport: viewport.name,
        dimensions: { width: rect.width, height: rect.height },
        responsive: isResponsive,
        score: Object.values(isResponsive).filter(Boolean).length / Object.keys(isResponsive).length * 100
      };
    }, viewport, tableType);
  }

  async testFormComponent(page, viewport, formType) {
    return await page.evaluate((viewport, formType) => {
      const form = document.querySelector(`[data-testid="${formType}-form"]`);
      if (!form) return { error: `${formType} form not found` };

      const rect = form.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(form);
      
      const isResponsive = {
        // Los campos deben apilarse en móviles
        mobileStacking: viewport.width < 768 ? 
          window.getComputedStyle(form).flexDirection === 'column' : true,
        
        // Los campos deben tener tamaño apropiado para touch
        touchFriendly: () => {
          const inputs = form.querySelectorAll('input, select, textarea, button');
          let allTouchFriendly = true;
          inputs.forEach(input => {
            const inputRect = input.getBoundingClientRect();
            if (inputRect.height < 44 || inputRect.width < 44) {
              allTouchFriendly = false;
            }
          });
          return allTouchFriendly;
        },
        
        // No debe causar overflow
        noOverflow: form.scrollWidth <= form.clientWidth,
        
        // Debe ser legible
        isReadable: computedStyle.fontSize && parseFloat(computedStyle.fontSize) >= 14,
        
        // Los labels deben ser visibles
        labelsVisible: form.querySelectorAll('label').length > 0
      };

      return {
        component: `${formType}Form`,
        viewport: viewport.name,
        dimensions: { width: rect.width, height: rect.height },
        responsive: isResponsive,
        score: Object.values(isResponsive).filter(Boolean).length / Object.keys(isResponsive).length * 100
      };
    }, viewport, formType);
  }

  async saveScreenshot(screenshot, filename) {
    try {
      await fs.mkdir('screenshots', { recursive: true });
      await fs.writeFile(`screenshots/${filename}`, screenshot);
    } catch (error) {
      console.error('Error saving screenshot:', error);
    }
  }

  async generateComponentReport(componentName, results) {
    const report = {
      component: componentName,
      timestamp: new Date().toISOString(),
      summary: {
        totalTests: results.length,
        averageScore: results.reduce((acc, r) => acc + (r.score || 0), 0) / results.length,
        passedTests: results.filter(r => (r.score || 0) >= 80).length,
        failedTests: results.filter(r => (r.score || 0) < 80).length
      },
      results: results,
      recommendations: this.generateComponentRecommendations(results)
    };

    const reportPath = `reports/component-${componentName.toLowerCase()}-${Date.now()}.json`;
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    
    return report;
  }

  generateComponentRecommendations(results) {
    const recommendations = [];
    
    // Analizar scores bajos
    const lowScores = results.filter(r => (r.score || 0) < 80);
    if (lowScores.length > 0) {
      recommendations.push({
        type: 'performance',
        priority: 'high',
        message: `${lowScores.length} viewports with low responsive scores. Review component design.`,
        affectedViewports: lowScores.map(r => r.viewport)
      });
    }

    // Analizar errores específicos
    const errors = results.filter(r => r.error);
    if (errors.length > 0) {
      recommendations.push({
        type: 'functionality',
        priority: 'critical',
        message: `${errors.length} tests failed with errors. Check component implementation.`,
        errors: errors.map(r => r.error)
      });
    }

    return recommendations;
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

module.exports = ComponentResponsiveTester;
