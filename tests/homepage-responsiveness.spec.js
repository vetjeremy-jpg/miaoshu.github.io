const {test,expect}=require('@playwright/test');
test('new collection, shelf and mood actions are ready on first click',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('./',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.hero-index').getByRole('link',{name:/^[\d,]+ 本小說$/})).toBeVisible();
 await expect(page.locator('.hero-index').getByRole('link',{name:/^[\d,]+ 張外部相片$/})).toBeVisible();
 const shelf=await page.evaluate(()=>{const b=document.getElementById('show-all-novels'),t=performance.now();b.click();return {ms:performance.now()-t,expanded:b.getAttribute('aria-expanded')}});
 expect(shelf.ms).toBeLessThan(100);expect(shelf.expanded).toBe('true');
 await page.locator('#moonlit-discovery>summary').click();await page.locator('.moonlit-mood-selector>summary').click();
 const mood=await page.evaluate(()=>{const b=document.querySelector('[data-mood="read"]'),t=performance.now();b.click();return {ms:performance.now()-t,text:document.querySelector('.moonlit-result strong').textContent}});
 expect(mood.ms).toBeLessThan(100);expect(mood.text.length).toBeGreaterThan(0);
});
test('stalled support service gets immediate feedback and restores the button',async({page})=>{
 await page.route('**/api/likes*',route=>route.request().method()==='GET'?route.abort():new Promise(()=>{}));
 await page.goto('./',{waitUntil:'domcontentloaded'});const button=page.locator('#like-site');await button.scrollIntoViewIfNeeded();await expect(button).toBeEnabled();
 const state=await page.evaluate(()=>{const b=document.getElementById('like-site'),t=performance.now();b.click();return {ms:performance.now()-t,text:b.textContent,busy:b.getAttribute('aria-busy')}});
 expect(state.ms).toBeLessThan(100);expect(state.busy).toBe('true');expect(state.text).toContain('正在儲存');
 await expect(button).toBeEnabled({timeout:5500});await expect(page.locator('#support-feedback')).toContainText('連線逾時');
});
test('chapter likes remain usable after initial service failure',async({page})=>{
 await page.route('**/api/likes*',route=>route.abort());await page.goto('books/jiankangjie-tingquanyin/',{waitUntil:'domcontentloaded'});
 const button=page.locator('.chapter-like').first();await expect(button).toBeEnabled();await button.click();await expect(button).toBeEnabled();await expect(button).toContainText('重試');
});

test('all three Moonlit sites have visible reciprocal homepage entrances', async ({page}) => {
 for (const width of [320,390,1024,1440]) {
  await page.setViewportSize({width,height:844});
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const network=page.locator('.hero-network-inline');
  await expect(network.getByRole('link',{name:/喵叔寫作工坊/})).toBeVisible();
  await expect(network.getByRole('link',{name:/喵叔的吃喝玩樂情報/})).toBeVisible();
  await expect(network.getByRole('link',{name:/喵叔寫作工坊/})).toHaveAttribute('href','writing-workshop/');
  await expect(network.getByRole('link',{name:/喵叔的吃喝玩樂情報/})).toHaveAttribute('href','fun-guide/');
  const geometry=await network.evaluate(el=>{
   const links=[...el.querySelectorAll('.miaoshu-network-link')],width=document.documentElement.clientWidth;
   return {inBounds:links.every(link=>{const r=link.getBoundingClientRect();return r.left>=-1&&r.right<=width+1&&r.top>=0&&r.bottom<=innerHeight&&r.height>=44;}), overflow:document.documentElement.scrollWidth-width};
  });
  expect(geometry.inBounds, width+'px sister-site entrances are immediately visible within the homepage navigation').toBeTruthy();
  expect(geometry.overflow).toBeLessThanOrEqual(1);
 }
 await page.goto('writing-workshop/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.network-shortcuts a[href="../"]')).toBeVisible();
 await expect(page.locator('.network-shortcuts a[href="../fun-guide/"]')).toBeVisible();
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('.sister-sites a[href="../"]')).toBeVisible();
 await expect(page.locator('.sister-sites a[href="../writing-workshop/"]')).toBeVisible();
});
