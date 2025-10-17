/**
 * Table Component Responsive Tests
 * 
 * Tests para verificar que las tablas se comportan correctamente
 * en diferentes dispositivos (scroll horizontal en móviles, cards, etc.).
 */

describe('Table Component Responsiveness', () => {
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

  const tableTests = [
    {
      name: 'UsuariosTable',
      url: '/usuarios',
      selector: '[data-testid="usuarios-table"]'
    },
    {
      name: 'VisitasExternasTable',
      url: '/visitas-externas',
      selector: '[data-testid="visitas-table"]'
    }
  ];

  const viewports = [
    { name: 'mobile-xs', width: 375, height: 667 },
    { name: 'mobile-sm', width: 414, height: 896 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1920, height: 1080 }
  ];

  tableTests.forEach(tableTest => {
    describe(`${tableTest.name}`, () => {
      viewports.forEach(viewport => {
        describe(`${viewport.name} (${viewport.width}x${viewport.height})`, () => {
          beforeEach(async () => {
            await page.goto(`${baseUrl}${tableTest.url}`, { 
              waitUntil: 'networkidle0',
              timeout: 30000 
            });
            await page.waitForSelector(tableTest.selector, { timeout: 10000 });
          });

          test('should load table without errors', async () => {
            const table = await page.$(tableTest.selector);
            expect(table).toBeTruthy();
          });

          test('should be responsive to viewport size', async () => {
            const metrics = await testResponsiveness(page, tableTest.selector, viewport);
            
            expect(metrics.isVisible).toBe(true);
            expect(metrics.width).toBeGreaterThan(0);
            expect(metrics.height).toBeGreaterThan(0);
          });

          test('should handle horizontal overflow appropriately', async () => {
            const metrics = await testResponsiveness(page, tableTest.selector, viewport);
            
            if (viewport.width < 768) {
              // En móviles, puede tener scroll horizontal
              // pero no debe causar problemas de layout
              expect(metrics.isInViewport).toBe(true);
            } else {
              // En desktop, no debe tener overflow
              expect(metrics.hasOverflow).toBe(false);
            }
          });

          test('should have readable text', async () => {
            const metrics = await testResponsiveness(page, tableTest.selector, viewport);
            
            // Verificar que el texto es legible
            const fontSize = parseFloat(metrics.fontSize);
            expect(fontSize).toBeGreaterThanOrEqual(12);
          });

          test('should have appropriate cell sizes', async () => {
            const cellSizes = await page.evaluate((selector) => {
              const table = document.querySelector(selector);
              if (!table) return null;

              const cells = table.querySelectorAll('td, th');
              const sizes = Array.from(cells).map(cell => {
                const rect = cell.getBoundingClientRect();
                return {
                  width: rect.width,
                  height: rect.height
                };
              });

              return {
                averageWidth: sizes.reduce((acc, s) => acc + s.width, 0) / sizes.length,
                averageHeight: sizes.reduce((acc, s) => acc + s.height, 0) / sizes.length,
                minWidth: Math.min(...sizes.map(s => s.width)),
                minHeight: Math.min(...sizes.map(s => s.height))
              };
            }, tableTest.selector);

            expect(cellSizes).toBeTruthy();
            expect(cellSizes.minWidth).toBeGreaterThan(30);
            expect(cellSizes.minHeight).toBeGreaterThan(20);
          });

          test('should capture screenshot', async () => {
            await captureScreenshot(page, `${tableTest.name}-${viewport.name}.png`);
            expect(true).toBe(true);
          });
        });
      });
    });
  });
});
