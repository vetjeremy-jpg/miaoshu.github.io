const { test, expect, devices } = require('@playwright/test');

for (const [name, options] of [
  ['desktop', { viewport: { width: 1440, height: 900 } }],
  ['iPhone', devices['iPhone 13']],
]) {
  test(`home Tonight jump stays native and immediate on ${name}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
    try {
      const page = await context.newPage();
      const origin = new URL(baseURL).origin;
      await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await page.goto(baseURL, { waitUntil: 'domcontentloaded' });
      const normalScroll = await page.locator('html').evaluate(html => getComputedStyle(html).scrollBehavior);
      const link = page.locator('a.hero-primary[href="#tonight"]');
      if (name === 'iPhone') await link.tap();
      else { await link.focus(); await page.keyboard.press('Enter'); }
      await expect(page).toHaveURL(/#tonight$/);
      await expect(page.locator('#tonight-title')).toBeInViewport();
      await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
      await page.evaluate(() => history.back());
      await expect(page).not.toHaveURL(/#tonight$/);
      await expect(page.locator('html')).toHaveCSS('scroll-behavior', normalScroll);
    } finally {
      await context.close();
    }
  });
}
