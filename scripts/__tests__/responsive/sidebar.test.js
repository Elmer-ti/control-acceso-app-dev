/**
 * Sidebar Responsive Tests
 * 
 * Tests para verificar que el sidebar se comporta correctamente
 * en diferentes dispositivos (drawer en móviles, fijo en desktop).
 */

describe('Sidebar Responsiveness', () => {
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
        await page.waitForSelector('[data-testid="sidebar"]', { timeout: 10000 });
      });

      test('should load sidebar without errors', async () => {
        const sidebar = await page.$('[data-testid="sidebar"]');
        expect(sidebar).toBeTruthy();
      });

      test('should be responsive to viewport size', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="sidebar"]', viewport);
        
        expect(metrics.isVisible).toBe(true);
        expect(metrics.width).toBeGreaterThan(0);
        expect(metrics.height).toBeGreaterThan(0);
      });

      test('should behave as drawer on mobile', async () => {
        if (viewport.width < 768) {
          // En móviles, el sidebar debe ser un drawer
          const sidebar = await page.$('[data-testid="sidebar"]');
          const isDrawer = await page.evaluate((el) => {
            const style = window.getComputedStyle(el);
            return style.position === 'fixed' || style.position === 'absolute';
          }, sidebar);
          
          expect(isDrawer).toBe(true);
        }
      });

      test('should be fixed on desktop', async () => {
        if (viewport.width >= 1024) {
          // En desktop, el sidebar debe ser fijo
          const sidebar = await page.$('[data-testid="sidebar"]');
          const isFixed = await page.evaluate((el) => {
            const style = window.getComputedStyle(el);
            return style.position === 'fixed' || style.position === 'static';
          }, sidebar);
          
          expect(isFixed).toBe(true);
        }
      });

      test('should have appropriate width', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="sidebar"]', viewport);
        
        // El sidebar debe tener un ancho apropiado
        if (viewport.width < 768) {
          // En móviles, puede ser más ancho (drawer)
          expect(metrics.width).toBeGreaterThan(200);
        } else {
          // En desktop, debe ser más estrecho
          expect(metrics.width).toBeLessThan(400);
        }
      });

      test('should not cause horizontal overflow', async () => {
        const metrics = await testResponsiveness(page, '[data-testid="sidebar"]', viewport);
        
        expect(metrics.hasOverflow).toBe(false);
      });

      test('should capture screenshot', async () => {
        await captureScreenshot(page, `sidebar-${viewport.name}.png`);
        expect(true).toBe(true);
      });
    });
  });
});
