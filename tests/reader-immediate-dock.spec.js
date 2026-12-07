const {test,expect}=require('@playwright/test');

test('reader actions work on a phone without waiting for the optional moonlight bundle',async({page})=>{
 await page.setViewportSize({width:390,height:840});
 await page.route('https://**/*',route=>route.abort());
 await page.route('**/moonlit-refinement-reader.js?*',route=>route.abort());
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('books/meiyue-shiwu/index.html#chapter-1',{waitUntil:'domcontentloaded'});
 const dock=page.getByRole('group',{name:'快速閱讀工具'});
 await expect(dock).toBeVisible();
 await dock.getByRole('button',{name:'下一章'}).click();
 await expect(page).toHaveURL(/#chapter-2$/);
 await dock.getByRole('button',{name:'放大文字'}).click();
 await expect(page.locator('html')).toHaveCSS('--reader-size','19px');
 await dock.getByRole('button',{name:'啟用專注閱讀'}).click();
 await expect(dock.getByRole('button',{name:'退出專注閱讀'})).toHaveAttribute('aria-pressed','true');
 await dock.getByRole('button',{name:'上一章'}).click();
 await expect(page).toHaveURL(/#chapter-1$/);
 expect(errors).toEqual([]);
});

test('scrolling updates the reader progress without using optional scripts',async({page})=>{
 await page.setViewportSize({width:390,height:840});
 await page.route('https://**/*',route=>route.abort());
 await page.route('**/moonlit-refinement-reader.js?*',route=>route.abort());
 await page.goto('books/meiyue-shiwu/index.html',{waitUntil:'domcontentloaded'});
 const progress=page.locator('.moonlit-reader-dock .reading-percent');
 await expect(progress).toHaveAttribute('aria-valuenow','0');
 await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight*.65,behavior:'instant'}));
 await expect.poll(async()=>Number(await progress.getAttribute('aria-valuenow'))).toBeGreaterThan(50);
});
