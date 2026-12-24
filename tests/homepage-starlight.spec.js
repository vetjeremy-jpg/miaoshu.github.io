const {test, expect}=require('@playwright/test');

for(const width of [390,1280]){
 test(`starlight never intercepts the homepage action at ${width}px`,async({page,baseURL})=>{
  await page.setViewportSize({width,height:820});
  await page.route('https://**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const sky=page.locator('.hero-starlight');
  await expect(sky).toHaveAttribute('aria-hidden','true');
  await expect(sky).toHaveCSS('pointer-events','none');
  const variant=width<701?'mobile':'desktop';
  expect(await sky.locator('.hero-galaxy-band').evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).toContain('moonlit-galaxy-1224-narrow-'+variant+'.webp');
  await expect(page.locator('.hero-sky-credit')).toHaveCount(0);
  const band=sky.locator('.hero-galaxy-band');
  const style=await band.evaluate(el=>{const c=getComputedStyle(el,'::before');return {size:c.backgroundSize,mask:c.maskImage,transform:c.transform};});
  expect(style.size).toContain(width<701?'auto 225px':'100% auto');
  expect(style.mask).toContain('linear-gradient');
  expect(style.mask).toContain(width<701?'205px':'76%');
  const starLayer=await sky.evaluate(el=>{const c=getComputedStyle(el,'::after');return {image:c.backgroundImage,blend:c.mixBlendMode,mask:c.maskImage,pointerEvents:c.pointerEvents};});
  expect(starLayer.image).toContain('moonlit-lower-stars-photographic.webp');
  expect(starLayer.blend).toBe('screen');
  expect(starLayer.mask).toContain('linear-gradient');
  expect(starLayer.pointerEvents).toBe('none');
  expect(await sky.evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).toContain('moonlit-lower-stars-photographic.webp');
  expect(style.transform).toBe(width<701?'matrix(1, 0, 0, 1, 0, 12)':'matrix(1, 0, 0, 1, 0, 64)');
  expect(await page.locator('.moonlight-emblem').evaluate(el=>getComputedStyle(el).transform)).toBe(style.transform);
  const heroBox=await page.locator('header.hero').boundingBox(),skyBox=await sky.boundingBox();
  expect(skyBox.height).toBeGreaterThanOrEqual(heroBox.height-2);
  await expect(page.locator('.moonlight-emblem')).toBeVisible();
  if(width<701)await expect(page.locator('.moonlight-emblem')).toHaveCSS('width','202px');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.locator('.hero-primary').click();
  await expect(page).toHaveURL(/#tonight$/);
 });
}

for(const [path,label] of [['gallery/','攝影館'],['posts/','札記'],['videos/','影片'],['comics/','漫畫']]){
 test(`${label} highlights the current section without replacing navigation`,async({page})=>{
  await page.setViewportSize({width:390,height:840});
  await page.route('https://**/*',route=>route.abort());
  await page.goto(path,{waitUntil:'domcontentloaded'});
  const current=page.locator('header nav a[aria-current="page"]');
  await expect(current).toHaveText(label);
  expect(await current.evaluate(el=>getComputedStyle(el,'::after').height)).toBe('2px');
  await expect(page.locator('header nav').getByRole('link',{name:/首頁/})).toBeVisible();
 });
}

for(const width of [390,1280]){
 test(`the About crescent stays smaller than the homepage crescent at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:820});
  await page.route('https://**/*',route=>route.abort());
  await page.goto('about/',{waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading',{name:'關於喵叔'})).toBeVisible();
  await expect(page.locator('.hero>.moon')).toHaveCSS('width',width<701?'170px':'240px');
  await expect(page.locator('.about-stardust')).toHaveCSS('pointer-events','none');
  await expect(page.locator('.hero>.moon')).toHaveCSS('opacity','0.97');
  await expect(page.locator('#about-crescent-gold stop').first()).toHaveAttribute('stop-color','#e4edfa');
  expect(await page.locator('.about-galaxy').evaluate(e=>getComputedStyle(e,'::before').backgroundImage)).toContain('milky-way-eso-panorama-mobile.webp');
  await expect(page.getByRole('link',{name:'ESO/S. Brunier'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 });
}
