#!/usr/bin/env node

/**
 * Automated Responsive Testing for CI/CD
 * 
 * Este script está optimizado para ejecutarse en pipelines de CI/CD
 * con reportes detallados y notificaciones de errores.
 */

const puppeteer = require('puppeteer');
const fs = require('fs').promises;
const path = require('path');

class AutomatedResponsiveTester {
  constructor(options = {}) {
    this.options = {
      baseUrl: options.baseUrl || 'http://localhost:3000',
      headless: options.headless !== false,
      timeout: options.timeout || 30000,
      outputDir: options.outputDir || 'test-results',
      ...options
    };
    
    this.browser = null;
    this.results = [];
    this.errors = [];
  }

  async init() {
    console.log('🚀 Initializing Automated Responsive Testing...');
    
    this.browser = await puppeteer.launch({
      headless: this.options.headless,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ],
      defaultViewport: null
    });

    // Crear directorio de resultados
    await fs.mkdir(this.options.outputDir, { recursive: true });
  }

  async testResponsiveness() {
    const testConfigs = [
      {
        name: 'Layout Responsiveness',
        url: '/dashboard',
        selector: '[data-testid="main-layout"]',
        viewports: [
          { name: 'mobile', width: 375, height: 667 },
          { name: 'tablet', width: 768, height: 1024 },
          { name: 'desktop', width: 1920, height: 1080 }
        ]
      },
      {
        name: 'Sidebar Responsiveness',
        url: '/dashboard',
        selector: '[data-testid="sidebar"]',
        viewports: [
          { name: 'mobile', width: 375, height: 667 },
          { name: 'tablet', width: 768, height: 1024 },
          { name: 'desktop', width: 1920, height: 1080 }
        ]
      },
      {
        name: 'Table Responsiveness',
        url: '/usuarios',
        selector: '[data-testid="usuarios-table"]',
        viewports: [
          { name: 'mobile', width: 375, height: 667 },
          { name: 'tablet', width: 768, height: 1024 },
          { name: 'desktop', width: 1920, height: 1080 }
        ]
      }
    ];

    for (const config of testConfigs) {
      await this.testComponent(config);
    }
  }

  async testComponent(config) {
    console.log(`🧪 Testing ${config.name}...`);
    
    const page = await this.browser.newPage();
    
    try {
      for (const viewport of config.viewports) {
        await page.setViewport({
          width: viewport.width,
          height: viewport.height,
          deviceScaleFactor: 1
        });

        // Navegar a la página
        await page.goto(`${this.options.baseUrl}${config.url}`, {
          waitUntil: 'networkidle0',
          timeout: this.options.timeout
        });

        // Esperar a que el componente se cargue
        await page.waitForSelector(config.selector, { timeout: 10000 });

        // Ejecutar tests de responsividad
        const testResult = await this.runResponsiveTests(page, config, viewport);
        
        // Capturar screenshot
        const screenshot = await page.screenshot({
          fullPage: true,
          type: 'png'
        });

        // Guardar resultado
        const result = {
          component: config.name,
          viewport: viewport.name,
          dimensions: { width: viewport.width, height: viewport.height },
          ...testResult,
          screenshot: screenshot.toString('base64'),
          timestamp: new Date().toISOString()
        };

        this.results.push(result);

        // Guardar screenshot
        await this.saveScreenshot(screenshot, `${config.name}-${viewport.name}.png`);
      }

    } catch (error) {
      console.error(`❌ Error testing ${config.name}:`, error.message);
      this.errors.push({
        component: config.name,
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      await page.close();
    }
  }

  async runResponsiveTests(page, config, viewport) {
    return await page.evaluate((selector, viewport) => {
      const element = document.querySelector(selector);
      if (!element) {
        return { error: 'Element not found', score: 0 };
      }

      const rect = element.getBoundingClientRect();
      const computedStyle = window.getComputedStyle(element);
      
      // Tests de responsividad
      const tests = {
        // 1. Verificar que el elemento es visible
        isVisible: rect.width > 0 && rect.height > 0,
        
        // 2. Verificar que no hay overflow horizontal
        noHorizontalOverflow: element.scrollWidth <= element.clientWidth,
        
        // 3. Verificar que el elemento está dentro del viewport
        isInViewport: rect.top >= 0 && rect.left >= 0 && 
                     rect.bottom <= window.innerHeight && 
                     rect.right <= window.innerWidth,
        
        // 4. Verificar que el elemento es responsive
        isResponsive: viewport.width < 768 ? 
          (rect.width <= viewport.width * 0.95) : 
          (rect.width <= viewport.width * 0.8),
        
        // 5. Verificar que el texto es legible
        isReadable: parseFloat(computedStyle.fontSize) >= 12,
        
        // 6. Verificar que los elementos táctiles son apropiados
        isTouchFriendly: () => {
          const touchElements = element.querySelectorAll('button, a, input, select, textarea');
          let allTouchFriendly = true;
          touchElements.forEach(el => {
            const elRect = el.getBoundingClientRect();
            if (elRect.height < 44 || elRect.width < 44) {
              allTouchFriendly = false;
            }
          });
          return allTouchFriendly;
        },
        
        // 7. Verificar que el layout es flexible
        isFlexible: computedStyle.display === 'flex' || 
                   computedStyle.display === 'grid' ||
                   computedStyle.display === 'block'
      };

      // Calcular score
      const testResults = Object.values(tests).map(test => 
        typeof test === 'function' ? test() : test
      );
      const passedTests = testResults.filter(Boolean).length;
      const score = (passedTests / testResults.length) * 100;

      return {
        tests,
        score: Math.round(score),
        dimensions: {
          width: rect.width,
          height: rect.height,
          top: rect.top,
          left: rect.left
        },
        styles: {
          display: computedStyle.display,
          flexDirection: computedStyle.flexDirection,
          fontSize: computedStyle.fontSize,
          overflow: computedStyle.overflow
        }
      };
    }, config.selector, viewport);
  }

  async saveScreenshot(screenshot, filename) {
    try {
      const screenshotPath = path.join(this.options.outputDir, 'screenshots', filename);
      await fs.mkdir(path.dirname(screenshotPath), { recursive: true });
      await fs.writeFile(screenshotPath, screenshot);
    } catch (error) {
      console.error('Error saving screenshot:', error);
    }
  }

  generateReport() {
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.score >= 80).length;
    const failedTests = totalTests - passedTests;
    const averageScore = this.results.reduce((acc, r) => acc + r.score, 0) / totalTests;

    const report = {
      summary: {
        totalTests,
        passedTests,
        failedTests,
        averageScore: Math.round(averageScore),
        errorCount: this.errors.length,
        timestamp: new Date().toISOString()
      },
      results: this.results,
      errors: this.errors,
      recommendations: this.generateRecommendations()
    };

    return report;
  }

  generateRecommendations() {
    const recommendations = [];
    
    // Analizar scores bajos
    const lowScores = this.results.filter(r => r.score < 80);
    if (lowScores.length > 0) {
      recommendations.push({
        type: 'performance',
        priority: 'high',
        message: `${lowScores.length} components with low responsive scores`,
        details: lowScores.map(r => ({
          component: r.component,
          viewport: r.viewport,
          score: r.score
        }))
      });
    }

    // Analizar errores
    if (this.errors.length > 0) {
      recommendations.push({
        type: 'functionality',
        priority: 'critical',
        message: `${this.errors.length} components failed to load`,
        details: this.errors
      });
    }

    // Analizar problemas específicos
    const overflowIssues = this.results.filter(r => !r.tests?.noHorizontalOverflow);
    if (overflowIssues.length > 0) {
      recommendations.push({
        type: 'layout',
        priority: 'medium',
        message: `${overflowIssues.length} components have horizontal overflow`,
        details: overflowIssues.map(r => ({
          component: r.component,
          viewport: r.viewport
        }))
      });
    }

    const touchIssues = this.results.filter(r => !r.tests?.isTouchFriendly);
    if (touchIssues.length > 0) {
      recommendations.push({
        type: 'accessibility',
        priority: 'medium',
        message: `${touchIssues.length} components have touch accessibility issues`,
        details: touchIssues.map(r => ({
          component: r.component,
          viewport: r.viewport
        }))
      });
    }

    return recommendations;
  }

  async saveReport(report) {
    const reportPath = path.join(this.options.outputDir, 'responsive-test-report.json');
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    
    // Generar reporte HTML
    await this.generateHTMLReport(report);
    
    // Generar reporte para CI/CD
    await this.generateCIReport(report);
    
    console.log(`📊 Report saved to: ${reportPath}`);
    return reportPath;
  }

  async generateHTMLReport(report) {
    const html = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Responsive Test Report</title>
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
        .status-pass { color: #38a169; font-weight: bold; }
        .status-fail { color: #e53e3e; font-weight: bold; }
        .recommendations { background: #f8f9fa; padding: 30px; border-top: 1px solid #e0e0e0; }
        .recommendation { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #667eea; }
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
                <div class="metric-value">${report.summary.averageScore}%</div>
                <div class="metric-label">Average Score</div>
            </div>
        </div>
        
        <div class="results">
            <h2>📊 Test Results</h2>
            ${report.results.map(result => `
                <div class="result-item">
                    <div class="result-header">
                        <h3>${result.component} - ${result.viewport}</h3>
                        <span class="${result.score >= 80 ? 'status-pass' : 'status-fail'}">
                            ${result.score >= 80 ? '✅ PASS' : '❌ FAIL'} (${result.score}%)
                        </span>
                    </div>
                    <div class="result-content">
                        <p><strong>Dimensions:</strong> ${result.dimensions.width}x${result.dimensions.height}px</p>
                        <p><strong>Score:</strong> ${result.score}%</p>
                        ${result.tests ? `
                            <p><strong>Tests:</strong></p>
                            <ul>
                                <li>Visible: ${result.tests.isVisible ? '✅' : '❌'}</li>
                                <li>No Overflow: ${result.tests.noHorizontalOverflow ? '✅' : '❌'}</li>
                                <li>In Viewport: ${result.tests.isInViewport ? '✅' : '❌'}</li>
                                <li>Responsive: ${result.tests.isResponsive ? '✅' : '❌'}</li>
                                <li>Readable: ${result.tests.isReadable ? '✅' : '❌'}</li>
                                <li>Touch Friendly: ${result.tests.isTouchFriendly ? '✅' : '❌'}</li>
                            </ul>
                        ` : ''}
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
                    ${rec.details ? `<small>Details: ${JSON.stringify(rec.details)}</small>` : ''}
                </div>
            `).join('')}
        </div>
    </div>
</body>
</html>`;

    const htmlPath = path.join(this.options.outputDir, 'responsive-test-report.html');
    await fs.writeFile(htmlPath, html);
    console.log(`📄 HTML Report generated: ${htmlPath}`);
  }

  async generateCIReport(report) {
    // Reporte en formato que puede ser leído por CI/CD
    const ciReport = {
      testResults: {
        total: report.summary.totalTests,
        passed: report.summary.passedTests,
        failed: report.summary.failedTests,
        score: report.summary.averageScore
      },
      status: report.summary.failedTests === 0 ? 'PASS' : 'FAIL',
      timestamp: report.summary.timestamp,
      recommendations: report.recommendations.map(rec => ({
        type: rec.type,
        priority: rec.priority,
        message: rec.message
      }))
    };

    const ciPath = path.join(this.options.outputDir, 'ci-report.json');
    await fs.writeFile(ciPath, JSON.stringify(ciReport, null, 2));
    console.log(`🤖 CI Report generated: ${ciPath}`);
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async run() {
    try {
      await this.init();
      await this.testResponsiveness();
      
      const report = this.generateReport();
      await this.saveReport(report);
      
      console.log('\n🎉 Automated Responsive Testing completed!');
      console.log(`📊 Total tests: ${report.summary.totalTests}`);
      console.log(`✅ Passed: ${report.summary.passedTests}`);
      console.log(`❌ Failed: ${report.summary.failedTests}`);
      console.log(`📈 Average score: ${report.summary.averageScore}%`);
      
      // Exit code para CI/CD
      if (report.summary.failedTests > 0) {
        process.exit(1);
      }
      
      return report;
    } catch (error) {
      console.error('❌ Error during automated testing:', error);
      process.exit(1);
    } finally {
      await this.cleanup();
    }
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  const options = {
    baseUrl: process.env.BASE_URL || 'http://localhost:3000',
    headless: process.env.HEADLESS !== 'false',
    outputDir: process.env.OUTPUT_DIR || 'test-results'
  };
  
  const tester = new AutomatedResponsiveTester(options);
  tester.run().catch(console.error);
}

module.exports = AutomatedResponsiveTester;
