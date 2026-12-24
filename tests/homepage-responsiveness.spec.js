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

test('writing workshop mobile cover keeps the original upright book art and physical page edges',async({page})=>{
 await page.setViewportSize({width:1280,height:800});await page.goto('writing-workshop/',{waitUntil:'domcontentloaded'});
 const plate=page.locator('.plate-page'),art=plate.locator('.plate-text');
 await expect(plate).toBeVisible();
 const desktop=await plate.evaluate(p=>({pattern:p.innerHTML,ratio:getComputedStyle(p).aspectRatio,shadow:getComputedStyle(p).boxShadow,spine:getComputedStyle(p,'::after').content}));
 expect(desktop.ratio).toBe('0.86 / 1');expect(desktop.spine).toBe('none');
 for(const width of [320,375,390,430]){
  await page.setViewportSize({width,height:844});
  await expect(plate).toBeVisible();await expect(art).toBeVisible();
  const mobile=await plate.evaluate(p=>{
   const b=p.getBoundingClientRect(),t=p.querySelector('.plate-text').getBoundingClientRect(),label=p.querySelector('.plate-kicker').getBoundingClientRect();
   return {pattern:p.innerHTML,ratio:getComputedStyle(p).aspectRatio,shadow:getComputedStyle(p).boxShadow,spine:getComputedStyle(p,'::after').content,spineWidth:parseFloat(getComputedStyle(p,'::after').width),fits:b.left>=0&&b.right+9<=innerWidth+1,actualRatio:b.width/b.height,textFits:t.left>=b.left+8&&t.right<=b.right-5&&t.bottom<b.bottom-18,labelFits:label.right<=b.right,documentFits:document.documentElement.scrollWidth<=innerWidth+1}
  });
  expect(mobile.pattern).toBe(desktop.pattern);expect(mobile.ratio).toBe(desktop.ratio);
  expect(mobile.actualRatio).toBeCloseTo(.86,2);expect(mobile.spineWidth).toBe(9);expect(mobile.spine).toBe('""');expect(mobile.shadow).not.toBe(desktop.shadow);
  expect(mobile.fits).toBeTruthy();expect(mobile.textFits).toBeTruthy();expect(mobile.labelFits).toBeTruthy();expect(mobile.documentFits).toBeTruthy();
 }
 await page.setViewportSize({width:1280,height:800});
 const desktopAfter=await plate.evaluate(p=>({pattern:p.innerHTML,ratio:getComputedStyle(p).aspectRatio,shadow:getComputedStyle(p).boxShadow,spine:getComputedStyle(p,'::after').content}));
 expect(desktopAfter).toEqual(desktop);
});
