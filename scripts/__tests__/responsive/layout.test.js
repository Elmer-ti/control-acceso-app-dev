/**
 * Layout Responsive Tests
 * 
 * Tests para verificar que el layout principal es responsivo
 * en diferentes dispositivos y tamaños de pantalla.
 */

describe('Layout Responsiveness', () => {
  let page;
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

  beforeAll(async () => {
    page = await createPage();
  });

  afterAll(async () => {
    if (page) {
      await page.close();
    }
  });

  const viewports = [
    { name: 'mobile-xs', width: 375, height: 667 },
    { name: 'mobile-sm', width: 414, height: 896 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1920, height: 1080 }
  ];

  viewports.forEach(viewport => {
    describe(`${viewport.name} (${viewport.width}x${viewport.height})`, () => {
      beforeEach(async () => {
        await page.goto(`${baseUrl}/dashboard`, { 
          waitUntil: 'networkidle0',
          timeout: 30000 
        });
        await page.waitForSelector('[data-testid="main-layout"]', { timeout: 10000 });
      });

      test('should load layout without errors', async () => {
        const layout = await page.$('[data-testid="main-layout"]');
        expect(layout).toBeTruthy();
      });

      test('should be responsive to viewport size', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="main-layout"]', viewport);
        
        expect(metrics.isVisible).toBe(true);
        expect(metrics.width).toBeGreaterThan(0);
        expect(metrics.height).toBeGreaterThan(0);
      });

      test('should not have horizontal overflow', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="main-layout"]', viewport);
        
        expect(metrics.hasOverflow).toBe(false);
      });

      test('should be within viewport bounds', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="main-layout"]', viewport);
        
        expect(metrics.isInViewport).toBe(true);
      });

      test('should have appropriate dimensions for viewport', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="main-layout"]', viewport);
        
        // En móviles, el layout debe ocupar todo el ancho
        if (viewport.width < 768) {
          expect(metrics.width).toBeCloseTo(viewport.width, -1);
        }
        
        // En desktop, el layout debe ser más pequeño que el viewport
        if (viewport.width >= 1024) {
          expect(metrics.width).toBeLessThan(viewport.width);
        }
      });

      test('should capture screenshot', async () => {
        await captureScreenshot(page, `layout-${viewport.name}.png`);
        // Si llegamos aquí, la captura fue exitosa
        expect(true).toBe(true);
      });
    });
  });
});
