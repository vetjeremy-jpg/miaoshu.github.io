const {test,expect}=require('@playwright/test');
// Keep action traces and failure screenshots without serializing the full book
// DOM for every action in the chapter/viewport matrix.
test.use({trace:{mode:'retain-on-failure',snapshots:false,screenshots:false}});
for(const slug of ['the-bus-runs-tomorrow','xia-ke-xing','taipei-wumingye']){
 test(`${slug}: every directory link lands at its chapter heading`,async({page})=>{
  const chapterCount=slug==='taipei-wumingye'?59:slug==='the-bus-runs-tomorrow'?12:14;
  test.setTimeout(slug==='taipei-wumingye'?240000:90000);
  await page.route('https://**/*',r=>r.abort());
  await page.goto(`books/${slug}/index.html`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__moonlitReaderLoaded);
  for(const width of [1280,320,375,390,430]){
   await page.setViewportSize({width,height:850});
   for(let i=chapterCount;i>=1;i--){
    const link=page.locator(`#toc .toc a[href="#chapter-${i}"]`);
    await link.evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    await link.click();
    await expect(page).toHaveURL(new RegExp(`#chapter-${i}$`));
    await expect.poll(()=>page.locator(`#chapter-${i}`).evaluate(el=>Math.abs(el.getBoundingClientRect().top-document.querySelector('.topbar').getBoundingClientRect().height-16))).toBeLessThan(3);
    await expect(page.locator(`#chapter-${i} h2`)).toBeFocused();
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
   }
  }
  await page.goto('about:blank');
  const deepChapter=slug==='the-bus-runs-tomorrow'?12:14;
  await page.goto(`books/${slug}/index.html#chapter-${deepChapter}`);
  await expect.poll(()=>page.locator(`#chapter-${deepChapter}`).evaluate(el=>Math.abs(el.getBoundingClientRect().top-document.querySelector('.topbar').getBoundingClientRect().height-16))).toBeLessThan(3);
  await page.locator(`#chapter-${deepChapter} a[href="#toc"]`).click();
  await page.locator('#chapter-search').fill(slug==='xia-ke-xing'?'第十三回':slug==='taipei-wumingye'?'第五十九章':'先走過去');
  await expect(page.locator('#toc .toc a:visible')).toHaveCount(1);
  await page.locator('#toc .toc a:visible').click();
  await page.goBack();
  await expect(page).toHaveURL(/#toc$/);
 });
}

test('chapter search supports Enter and Escape without interrupting IME composition',async({page})=>{
 await page.route('https://**/*',route=>route.abort());
 await page.goto('books/xia-ke-xing/index.html#toc',{waitUntil:'domcontentloaded'});
 const search=page.locator('#chapter-search');
 await search.fill('第十三回');
 await expect(page.locator('#toc .toc a:visible')).toHaveCount(1);
 await search.dispatchEvent('keydown',{key:'Enter',isComposing:true,bubbles:true});
 await expect(page).toHaveURL(/#toc$/);
 await search.press('Escape');
 await expect(search).toHaveValue('');
 await expect(search).toBeFocused();
 await expect(page.locator('#toc .toc a:visible')).toHaveCount(14);
 await search.fill('第十三回');
 await search.press('Enter');
 await expect(page).toHaveURL(/#chapter-13$/);
 await expect(page.locator('#chapter-13 h2')).toBeFocused();
});

for(const width of [390,1280]){
 test(`novel reader starts without errors and opens a chapter at ${width}px`,async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width,height:844});
  await page.route('https://**/*',route=>new URL(route.request().url()).origin===new URL(test.info().project.use.baseURL).origin?route.continue():route.abort());
  await page.goto('books/',{waitUntil:'domcontentloaded'});
  await page.locator('a[href*="meiyue-shiwu"]').first().click();
  await page.locator('#toc .toc a[href="#chapter-2"]').click();
  await expect(page).toHaveURL(/#chapter-2$/);
  await expect(page.locator('#chapter-2 h2')).toBeFocused();
  await expect(page.locator('.moonlit-reader-dock .reading-percent')).toHaveAttribute('role','progressbar');
  expect(errors).toEqual([]);
 });
}

for (const width of [320,375,390,430,1280]) {
 test(`compact reading dock works at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:844});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('books/liangzhongtiankong/#chapter-2',{waitUntil:'domcontentloaded'});
  const dock=page.getByRole('group',{name:'快速閱讀工具'});
  const settings=dock.getByText('閱讀設定',{exact:true});
  const next=dock.getByRole('button',{name:'下一章'});
  const prev=dock.getByRole('button',{name:'上一章'});
  const toc=dock.getByRole('button',{name:'目錄'});
  await expect(dock).toBeVisible();
  for (const control of [prev,toc,settings,next]) {
   const rect=await control.boundingBox();
   expect(rect.x).toBeGreaterThanOrEqual(0);
   expect(rect.x+rect.width).toBeLessThanOrEqual(width+1);
   expect(rect.height).toBeGreaterThanOrEqual(44);
  }
  await next.click();
  await expect(page).toHaveURL(/#chapter-3$/);
  await expect(page.locator('#chapter-3 h2')).toBeFocused();
  await prev.click();
  await expect(page).toHaveURL(/#chapter-2$/);
  await settings.click();
  await dock.getByRole('button',{name:'還原字級'}).click();
  await dock.getByRole('button',{name:'放大文字'}).click();
  await expect.poll(()=>page.evaluate(()=>document.documentElement.style.getPropertyValue('--reader-size'))).toBe('19px');
  await dock.getByRole('button',{name:'切換行距'}).click();
  await expect(page.locator('body')).toHaveClass(/moonlit-wide-spacing/);
  await dock.getByRole('button',{name:'啟用專注閱讀'}).click();
  await expect(page.locator('body')).toHaveClass(/moonlit-focus-mode/);
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  await expect(dock.getByRole('button',{name:'放大文字'})).toBeHidden();
  await toc.click();
  await expect(page).toHaveURL(/#toc$/);
  await expect(page.locator('#toc h2')).toBeFocused();
  await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}

test('reader immersion uses native fullscreen and preserves the paragraph when entering/exiting',async({page})=>{
 await page.setViewportSize({width:1280,height:844});
 await page.route('https://**/*',r=>r.abort());
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('books/liangzhongtiankong/#chapter-2',{waitUntil:'load'});
 const dock=page.getByRole('group',{name:'快速閱讀工具'}),settings=dock.locator('summary'),toggle=dock.locator('[data-act="focus"]');
 const exit=page.getByRole('button',{name:'退出沉浸式全螢幕閱讀'});
 await expect(exit).toBeHidden();
 const hasNative=await page.evaluate(()=>document.fullscreenEnabled&&typeof document.documentElement.requestFullscreen==='function');
 expect(hasNative).toBeTruthy();
 const mark=page.locator('#chapter-2 .chapter-body p').nth(5);
 const position=()=>mark.evaluate(p=>p.getBoundingClientRect().top);
 await mark.evaluate(p=>{const root=document.documentElement,previous=root.style.scrollBehavior;root.style.scrollBehavior='auto';scrollTo({top:scrollY+p.getBoundingClientRect().top-120,behavior:'auto'});root.style.scrollBehavior=previous});
 const before=await position();
 await settings.click();await toggle.click();
 await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===document.documentElement)).toBe(true);
 await expect(page.locator('body')).toHaveClass(/moonlit-focus-mode/);
 await expect.poll(()=>page.locator('#chapter-2 .chapter-body p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(24);
 await expect(exit).toBeVisible();
 await expect.poll(async()=>Math.abs(await position()-before)).toBeLessThan(8);
 const focusFont=()=>mark.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
 const focusType=page.getByRole('group',{name:'全螢幕閱讀字級'});
 await expect(focusType).toBeVisible();await focusType.getByRole('button',{name:'放大全螢幕文字'}).click();
 await expect.poll(focusFont).toBe(26);await expect.poll(async()=>Math.abs(await position()-before)).toBeLessThan(8);
 await focusType.getByRole('button',{name:'縮小全螢幕文字'}).click();await expect.poll(focusFont).toBe(24);
 await exit.click();
 await expect.poll(()=>page.evaluate(()=>document.fullscreenElement)).toBe(null);
 await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
 await expect(exit).toBeHidden();
 await expect.poll(async()=>Math.abs(await position()-before)).toBeLessThan(8);
 await expect(page).toHaveURL(/#chapter-2$/);
 if(!await dock.locator('details').evaluate(el=>el.open))await settings.click();
 await toggle.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===document.documentElement)).toBe(true);
 await dock.getByRole('button',{name:'下一章'}).click();
 await expect(page).toHaveURL(/#chapter-3$/);
 await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===document.documentElement)).toBe(true);
 await dock.getByRole('button',{name:'目錄'}).click();
 await expect.poll(()=>page.evaluate(()=>document.fullscreenElement)).toBe(null);
 await expect(page).toHaveURL(/#toc$/);
 await expect(page.locator('#toc h2')).toBeFocused();
 await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
 expect(errors).toEqual([]);
});

test('reader immersion gracefully falls back without Fullscreen API on mobile and exits without losing chapter',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined,configurable:true});Object.defineProperty(Element.prototype,'webkitRequestFullscreen',{value:undefined,configurable:true})});
 await page.route('https://**/*',r=>r.abort());
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 for(const width of [320,375,390,430]){
  await page.setViewportSize({width,height:844});
  await page.goto('books/taipei-wumingye/#chapter-2',{waitUntil:'load'});
  const dock=page.getByRole('group',{name:'快速閱讀工具'}),settings=dock.locator('summary');
  const exit=page.getByRole('button',{name:'退出沉浸式全螢幕閱讀'});
  await expect(exit).toBeHidden();
  await settings.click();await dock.locator('[data-act="focus"]').click();
  await expect(page.locator('body')).toHaveClass(/moonlit-focus-mode/);
  await expect(page.locator('.reader-immersive-tip')).toContainText('頁內沉浸閱讀');
  await expect.poll(()=>page.locator('#chapter-2 .chapter-body p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(22);
  await expect(exit).toBeVisible();
  const bounds=await exit.boundingBox();expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1);expect(bounds.height).toBeGreaterThanOrEqual(44);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await exit.click();
  await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
  await expect(exit).toBeHidden();
  await expect(page).toHaveURL(/#chapter-2$/);
 }
 expect(errors).toEqual([]);
});
