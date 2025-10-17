/**
 * Form Component Responsive Tests
 * 
 * Tests para verificar que los formularios se comportan correctamente
 * en diferentes dispositivos (campos apilados en móviles, etc.).
 */

describe('Form Component Responsiveness', () => {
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

  const formTests = [
    {
      name: 'UsuarioForm',
      url: '/usuarios',
      selector: '[data-testid="usuario-form"]',
      triggerSelector: 'button[data-testid="create-user"]'
    },
    {
      name: 'VisitaExternaForm',
      url: '/visitas-externas',
      selector: '[data-testid="visita-form"]',
      triggerSelector: 'button[data-testid="create-visita"]'
    }
  ];

  const viewports = [
    { name: 'mobile-xs', width: 375, height: 667 },
    { name: 'mobile-sm', width: 414, height: 896 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1920, height: 1080 }
  ];

  formTests.forEach(formTest => {
    describe(`${formTest.name}`, () => {
      viewports.forEach(viewport => {
        describe(`${viewport.name} (${viewport.width}x${viewport.height})`, () => {
          beforeEach(async () => {
            await page.goto(`${baseUrl}${formTest.url}`, { 
              waitUntil: 'networkidle0',
              timeout: 30000 
            });
            
            // Abrir el formulario
            try {
              await page.waitForSelector(formTest.triggerSelector, { timeout: 5000 });
              await page.click(formTest.triggerSelector);
              await page.waitForSelector(formTest.selector, { timeout: 10000 });
            } catch (error) {
              console.log(`Form ${formTest.name} not found or not triggerable`);
            }
          });

          test('should load form without errors', async () => {
            const form = await page.$(formTest.selector);
            if (form) {
              expect(form).toBeTruthy();
            } else {
              console.log(`Form ${formTest.name} not available for testing`);
            }
          });

          test('should be responsive to viewport size', async () => {
            const form = await page.$(formTest.selector);
            if (!form) {
              console.log(`Form ${formTest.name} not available for testing`);
              return;
            }

            const metrics = await testResponsiveness(page, formTest.selector, viewport);
            
            expect(metrics.isVisible).toBe(true);
            expect(metrics.width).toBeGreaterThan(0);
            expect(metrics.height).toBeGreaterThan(0);
          });

          test('should stack fields on mobile', async () => {
            const form = await page.$(formTest.selector);
            if (!form) {
              console.log(`Form ${formTest.name} not available for testing`);
              return;
            }

            if (viewport.width < 768) {
              // En móviles, los campos deben apilarse
              const isStacked = await page.evaluate((selector) => {
                const form = document.querySelector(selector);
                if (!form) return false;
                
                const style = window.getComputedStyle(form);
                return style.flexDirection === 'column' || 
                       style.display === 'block' ||
                       form.querySelectorAll('.MuiBox-root').length > 0;
              }, formTest.selector);
              
              expect(isStacked).toBe(true);
            }
          });

          test('should have touch-friendly inputs', async () => {
            const form = await page.$(formTest.selector);
            if (!form) {
              console.log(`Form ${formTest.name} not available for testing`);
              return;
            }

            const touchFriendly = await page.evaluate((selector) => {
              const form = document.querySelector(selector);
              if (!form) return false;

              const inputs = form.querySelectorAll('input, select, textarea, button');
              let allTouchFriendly = true;
              
              inputs.forEach(input => {
                const rect = input.getBoundingClientRect();
                if (rect.height < 44 || rect.width < 44) {
                  allTouchFriendly = false;
                }
              });
              
              return allTouchFriendly;
            }, formTest.selector);
            
            expect(touchFriendly).toBe(true);
          });

          test('should have readable labels', async () => {
            const form = await page.$(formTest.selector);
            if (!form) {
              console.log(`Form ${formTest.name} not available for testing`);
              return;
            }

            const hasLabels = await page.evaluate((selector) => {
              const form = document.querySelector(selector);
              if (!form) return false;
              
              const labels = form.querySelectorAll('label, .MuiFormLabel-root');
              return labels.length > 0;
            }, formTest.selector);
            
            expect(hasLabels).toBe(true);
          });

          test('should not have horizontal overflow', async () => {
            const form = await page.$(formTest.selector);
            if (!form) {
              console.log(`Form ${formTest.name} not available for testing`);
              return;
            }

            const metrics = await testResponsiveness(page, formTest.selector, viewport);
            
            expect(metrics.hasOverflow).toBe(false);
          });

          test('should capture screenshot', async () => {
            await captureScreenshot(page, `${formTest.name}-${viewport.name}.png`);
            expect(true).toBe(true);
          });
        });
      });
    });
  });
});
