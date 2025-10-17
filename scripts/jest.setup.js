// Jest setup for responsive testing
const puppeteer = require('puppeteer');

// Global setup
beforeAll(async () => {
  global.browser = await puppeteer.launch({
    headless: process.env.CI === 'true',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
    defaultViewport: null
  });
});

// Global teardown
afterAll(async () => {
  if (global.browser) {
    await global.browser.close();
  }
});

// Helper functions
global.createPage = async () => {
  const page = await global.browser.newPage();
  return page;
};

global.testResponsiveness = async (page, selector, viewport) => {
  await page.setViewport({
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1
  });

  const element = await page.$(selector);
  if (!element) {
    throw new Error(`Element not found: ${selector}`);
  }

  const metrics = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;

    const rect = el.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(el);
    
    return {
      width: rect.width,
      height: rect.height,
      isVisible: rect.width > 0 && rect.height > 0,
      hasOverflow: el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight,
      isInViewport: rect.top >= 0 && rect.left >= 0 && 
                   rect.bottom <= window.innerHeight && 
                   rect.right <= window.innerWidth,
      fontSize: computedStyle.fontSize,
      display: computedStyle.display
    };
  }, selector);

  return metrics;
};

global.captureScreenshot = async (page, filename) => {
  const screenshot = await page.screenshot({
    fullPage: true,
    type: 'png'
  });
  
  // Save screenshot
  const fs = require('fs').promises;
  const path = require('path');
  
  try {
    await fs.mkdir('screenshots', { recursive: true });
    await fs.writeFile(path.join('screenshots', filename), screenshot);
  } catch (error) {
    console.error('Error saving screenshot:', error);
  }
  
  return screenshot;
};
