const {test, expect}=require('@playwright/test');

for(const width of [390,1280]){
 test(`starlight never intercepts the homepage action at ${width}px`,async({page,baseURL})=>{
  await page.setViewportSize({width,height:820});
  await page.route('https://**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const sky=page.locator('.hero-starlight');
  await expect(sky).toHaveAttribute('aria-hidden','true');
  await expect(sky).toHaveCSS('pointer-events','none');
  expect(await sky.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('radial-gradient');
  await expect(page.locator('.moonlight-emblem')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.locator('.hero-primary').click();
  await expect(page).toHaveURL(/#tonight$/);
 });
}
