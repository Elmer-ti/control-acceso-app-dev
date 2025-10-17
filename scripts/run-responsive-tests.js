#!/usr/bin/env node

/**
 * Main Responsive Testing Runner
 * 
 * Este script ejecuta todos los tests de responsividad
 * y genera reportes completos.
 */

const { getConfigFromEnv } = require('./config/test-config');
const ResponsiveTester = require('./responsive-testing');
const ComponentResponsiveTester = require('./component-responsive-test');
const AutomatedResponsiveTester = require('./automated-responsive-test');
const fs = require('fs').promises;
const path = require('path');

class ResponsiveTestRunner {
  constructor() {
    this.config = getConfigFromEnv();
    this.results = [];
    this.errors = [];
    this.startTime = Date.now();
  }

  async run() {
    console.log('🚀 Starting Responsive Testing Suite...');
    console.log(`📱 Environment: ${this.config.environment}`);
    console.log(`🌐 Base URL: ${this.config.baseUrl}`);
    console.log(`📊 Components: ${this.config.components.length}`);
    console.log(`📱 Viewports: ${this.config.viewports.length}`);
    
    try {
      // 1. Tests básicos de responsividad
      console.log('\n📋 Running basic responsive tests...');
      await this.runBasicTests();
      
      // 2. Tests específicos de componentes
      console.log('\n🧪 Running component-specific tests...');
      await this.runComponentTests();
      
      // 3. Tests automatizados
      console.log('\n🤖 Running automated tests...');
      await this.runAutomatedTests();
      
      // 4. Generar reporte final
      console.log('\n📊 Generating final report...');
      await this.generateFinalReport();
      
      console.log('\n🎉 All responsive tests completed successfully!');
      
    } catch (error) {
      console.error('❌ Error during testing:', error);
      process.exit(1);
    }
  }

  async runBasicTests() {
    const tester = new ResponsiveTester();
    
    try {
      await tester.init();
      
      for (const component of this.config.components) {
        for (const viewport of this.config.viewports) {
          const result = await tester.testComponent(component, viewport);
          this.results.push(result);
        }
      }
      
      const report = tester.generateReport();
      await this.saveReport(report, 'basic-responsive-tests.json');
      
    } catch (error) {
      console.error('Error in basic tests:', error);
      this.errors.push({ type: 'basic-tests', error: error.message });
    } finally {
      await tester.cleanup();
    }
  }

  async runComponentTests() {
    const tester = new ComponentResponsiveTester();
    
    try {
      await tester.init();
      
      for (const component of this.config.components) {
        const results = await tester.testComponentResponsiveness(component.name, {
          url: component.url,
          selector: component.selector,
          viewports: this.config.viewports
        });
        
        const report = await tester.generateComponentReport(component.name, results);
        await this.saveReport(report, `component-${component.name.toLowerCase()}-tests.json`);
      }
      
    } catch (error) {
      console.error('Error in component tests:', error);
      this.errors.push({ type: 'component-tests', error: error.message });
    } finally {
      await tester.cleanup();
    }
  }

  async runAutomatedTests() {
    const tester = new AutomatedResponsiveTester({
      baseUrl: this.config.baseUrl,
      headless: this.config.headless,
      timeout: this.config.timeout,
      outputDir: this.config.outputDir
    });
    
    try {
      const report = await tester.run();
      await this.saveReport(report, 'automated-responsive-tests.json');
      
    } catch (error) {
      console.error('Error in automated tests:', error);
      this.errors.push({ type: 'automated-tests', error: error.message });
    }
  }

  async generateFinalReport() {
    const endTime = Date.now();
    const duration = endTime - this.startTime;
    
    const finalReport = {
      summary: {
        environment: this.config.environment,
        baseUrl: this.config.baseUrl,
        totalTests: this.results.length,
        totalErrors: this.errors.length,
        duration: `${Math.round(duration / 1000)}s`,
        timestamp: new Date().toISOString()
      },
      results: this.results,
      errors: this.errors,
      recommendations: this.generateRecommendations(),
      config: {
        viewports: this.config.viewports,
        components: this.config.components
      }
    };

    await this.saveReport(finalReport, 'final-responsive-test-report.json');
    await this.generateHTMLReport(finalReport);
    await this.generateCIReport(finalReport);
  }

  generateRecommendations() {
    const recommendations = [];
    
    // Analizar errores
    if (this.errors.length > 0) {
      recommendations.push({
        type: 'error',
        priority: 'critical',
        message: `${this.errors.length} test suites failed`,
        details: this.errors
      });
    }
    
    // Analizar resultados
    const failedResults = this.results.filter(r => r.errors && r.errors.length > 0);
    if (failedResults.length > 0) {
      recommendations.push({
        type: 'performance',
        priority: 'high',
        message: `${failedResults.length} components failed responsive tests`,
        details: failedResults.map(r => ({
          component: r.component,
          viewport: r.viewport,
          errors: r.errors.length
        }))
      });
    }
    
    // Analizar scores bajos
    const lowScores = this.results.filter(r => r.score && r.score < 80);
    if (lowScores.length > 0) {
      recommendations.push({
        type: 'quality',
        priority: 'medium',
        message: `${lowScores.length} components have low responsive scores`,
        details: lowScores.map(r => ({
          component: r.component,
          viewport: r.viewport,
          score: r.score
        }))
      });
    }
    
    return recommendations;
  }

  async saveReport(report, filename) {
    try {
      await fs.mkdir(this.config.outputDir, { recursive: true });
      const reportPath = path.join(this.config.outputDir, filename);
      await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
      console.log(`📄 Report saved: ${reportPath}`);
    } catch (error) {
      console.error('Error saving report:', error);
    }
  }

  async generateHTMLReport(report) {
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
        .status-pass { color: #38a169; font-weight: bold; }
        .status-fail { color: #e53e3e; font-weight: bold; }
        .recommendations { background: #f8f9fa; padding: 30px; border-top: 1px solid #e0e0e0; }
        .recommendation { background: white; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #667eea; }
        .error { background: #fff5f5; border-left: 4px solid #e53e3e; padding: 10px; margin: 10px 0; border-radius: 4px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📱 Responsive Test Report</h1>
            <p>ControlAcceso V2 - ${report.summary.environment.toUpperCase()}</p>
            <p>${new Date().toLocaleDateString()} - ${report.summary.duration}</p>
        </div>
        
        <div class="summary">
            <div class="metric">
                <div class="metric-value">${report.summary.totalTests}</div>
                <div class="metric-label">Total Tests</div>
            </div>
            <div class="metric">
                <div class="metric-value" style="color: #e53e3e;">${report.summary.totalErrors}</div>
                <div class="metric-label">Errors</div>
            </div>
            <div class="metric">
                <div class="metric-value">${report.summary.duration}</div>
                <div class="metric-label">Duration</div>
            </div>
            <div class="metric">
                <div class="metric-value">${report.config.components.length}</div>
                <div class="metric-label">Components</div>
            </div>
        </div>
        
        <div class="results">
            <h2>📊 Test Results</h2>
            ${report.results.map(result => `
                <div class="result-item">
                    <div class="result-header">
                        <h3>${result.component} - ${result.viewport}</h3>
                        <span class="${result.errors && result.errors.length === 0 ? 'status-pass' : 'status-fail'}">
                            ${result.errors && result.errors.length === 0 ? '✅ PASS' : '❌ FAIL'}
                        </span>
                    </div>
                    <div class="result-content">
                        ${result.errors && result.errors.length > 0 ? `
                            <h4>Errors:</h4>
                            ${result.errors.map(error => `
                                <div class="error">
                                    <strong>${error.type}:</strong> ${error.message}
                                </div>
                            `).join('')}
                        ` : '<p>No errors detected</p>'}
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

    const htmlPath = path.join(this.config.outputDir, 'responsive-test-report.html');
    await fs.writeFile(htmlPath, html);
    console.log(`📄 HTML Report generated: ${htmlPath}`);
  }

  async generateCIReport(report) {
    const ciReport = {
      testResults: {
        total: report.summary.totalTests,
        errors: report.summary.totalErrors,
        duration: report.summary.duration
      },
      status: report.summary.totalErrors === 0 ? 'PASS' : 'FAIL',
      timestamp: report.summary.timestamp,
      environment: report.summary.environment,
      recommendations: report.recommendations.map(rec => ({
        type: rec.type,
        priority: rec.priority,
        message: rec.message
      }))
    };

    const ciPath = path.join(this.config.outputDir, 'ci-report.json');
    await fs.writeFile(ciPath, JSON.stringify(ciReport, null, 2));
    console.log(`🤖 CI Report generated: ${ciPath}`);
  }
}

// Ejecutar si es llamado directamente
if (require.main === module) {
  const runner = new ResponsiveTestRunner();
  runner.run().catch(console.error);
}

module.exports = ResponsiveTestRunner;
