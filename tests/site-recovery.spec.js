const {test,expect}=require('@playwright/test');
test('search exposes all results, restores URL filters and finds comics',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('search/');
 await expect(page.locator('.result')).toHaveCount(50);await page.getByRole('button',{name:'顯示更多結果 ↓'}).click();await expect(page.locator('.result')).toHaveCount(100);
 await page.locator('#q').fill('聽泉引');await page.locator('#filters').getByRole('button',{name:'漫畫',exact:true}).click();
 await expect(page.locator('.result')).toHaveCount(40);await expect(page).toHaveURL(/type=/);await page.reload();await expect(page.locator('#q')).toHaveValue('聽泉引');await expect(page.locator('#filters').getByRole('button',{name:'漫畫',exact:true})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'清除搜尋與篩選'}).click();await page.locator('#filters').getByRole('button',{name:'小說',exact:true}).click();await page.locator('#q').fill('台北');const first=await page.locator('#status').textContent();await page.locator('#q').fill('臺北');await expect(page.locator('#status')).toHaveText(first);await expect(page.locator('.result').filter({hasText:'臺北無名夜'})).toHaveCount(1);
 await page.locator('#q').fill('不會出現的關鍵字xyz');await expect(page.locator('#results')).toContainText('沒有找到');await expect(page.getByRole('button',{name:'清除搜尋與篩選'})).toBeVisible();
});
test('album catalogue failure has an in-place retry without duplicate albums',async({page})=>{
 let requests=0;await page.route('**/gallery-albums.json*',route=>++requests===1?route.abort():route.continue());
 await page.goto('gallery/',{waitUntil:'domcontentloaded'});await expect(page.locator('.gallery-album-status')).toContainText('暫時無法載入');await page.getByRole('button',{name:'重新載入相簿',exact:true}).click();await expect(page.locator('#album-street-daylight')).toHaveCount(1);await expect(page.locator('.gallery-album-status')).toBeHidden();
});
test('comic catalogue can recover without reloading the page',async({page})=>{
 let requests=0;await page.route('**/comic/pages.json',route=>++requests===1?route.fulfill({status:503,body:'Unavailable'}):route.continue());
 await page.goto('books/jiankangjie-tingquanyin/comic/',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'重新載入',exact:true}).click();await expect(page.locator('#seq option')).toHaveCount(39);await expect(page.locator('#counter')).toContainText('/ 39');await expect(page.locator('#art .message')).toHaveCount(0);
});

test('a failed full photo retries in the viewer and keeps navigation available',async({page})=>{
 let allow=false;const pixel=Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64');
 await page.route('**/*',route=>route.request().resourceType()==='image'?(allow?route.fulfill({status:200,contentType:'image/gif',body:pixel}):route.abort()):route.continue());
 await page.goto('gallery/#album-street-daylight',{waitUntil:'domcontentloaded'});await page.locator('.gallery-album-grid:has(#album-street-daylight) figure a').first().click();
 const viewer=page.locator('.gallery-photo-viewer');await expect(viewer).toBeVisible();await expect(viewer.locator('.photo-viewer-retry')).toBeVisible();
 allow=true;await viewer.getByRole('button',{name:'重新載入照片',exact:true}).click();await expect(viewer.locator('.photo-viewer-retry')).toBeHidden();await expect(viewer.locator('.photo-viewer-image')).toBeVisible();await viewer.getByRole('button',{name:'下一張',exact:true}).click();await expect(viewer.locator('.photo-viewer-count')).toContainText('02');await viewer.getByRole('button',{name:'關閉',exact:true}).click();await expect(viewer).toBeHidden();
});

test('gallery opens one album and returns to the same cover on mobile', async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await page.goto('gallery/');
 const cover=page.locator('.series-grid a[href="#album-street-daylight"]');
 await expect(cover).toBeVisible();
 await expect(page.locator('main > .gallery:visible')).toHaveCount(0);
 await cover.click();
 await expect(page).toHaveURL(/#album-street-daylight$/);
 await expect(page.locator('main > .gallery:visible')).toHaveCount(1);
 const start=page.getByRole('button',{name:'從第一張開始'});
 await start.click();
 const viewer=page.locator('dialog[open]');
 await expect(viewer).toHaveCount(1);
 await viewer.getByRole('button',{name:'下一張',exact:true}).click();
 await expect(viewer.locator('.photo-viewer-count')).toContainText('02');
 await viewer.getByRole('button',{name:'關閉',exact:true}).click();
 await expect(start).toBeFocused();
 await page.getByRole('button',{name:'相簿列表'}).click();
 await expect(page.locator('main > .gallery:visible')).toHaveCount(0);
 await expect(cover).toBeFocused();
});

test('comic paging retains keyboard focus and ignores multi-touch gestures',async({page})=>{
 await page.setViewportSize({width:390,height:740});
 await page.route('https://**/*',route=>route.abort());
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-2',{waitUntil:'domcontentloaded'});
 const prev=page.locator('#prev'),next=page.locator('#next');
 await prev.press('Enter');
 await expect(page).toHaveURL(/#page-1$/);
 await expect(next).toBeFocused();
 const art=page.locator('#art');
 await art.evaluate(element=>{
  const finger=(identifier,clientX)=>new Touch({identifier,target:element,clientX,clientY:100});
  for(const [type,touches,changedTouches] of [['touchstart',[finger(1,200)],[]],['touchmove',[finger(1,195),finger(2,185)],[]],['touchend',[],[finger(1,90)]]])
   element.dispatchEvent(new TouchEvent(type,{touches,changedTouches,bubbles:true}));
 });
 await expect(page).toHaveURL(/#page-1$/);
 await next.press('Enter');
 await expect(page).toHaveURL(/#page-2$/);
});

test('Fusheng search opens the current revision by its actual titles and printed chapter numbers',async({page})=>{
 await page.setViewportSize({width:1366,height:900});
 for(const [query,id,title] of [['靠岸的人','chapter-11','第十章：靠岸的人'],['認得的路','chapter-13','第十二章：認得的路'],['浮生 第10章','chapter-11','第十章：靠岸的人'],['浮生 第12章','chapter-13','第十二章：認得的路'],['10','chapter-11','第十章：靠岸的人'],['12','chapter-13','第十二章：認得的路']]){
  await page.goto('search/?q='+encodeURIComponent(query)+'&type='+encodeURIComponent('章節'));
  const hit=page.locator('#results a.result[href="../books/fushengsuiyue/trial-20261224.html#'+id+'"]');
  await expect(hit).toBeVisible();await expect(hit.locator('strong')).toHaveText(title);
  await expect(page.locator('#results a[href^="../books/fushengsuiyue/#chapter-"]')).toHaveCount(0);
  await hit.click();
  await expect(page).toHaveURL(new RegExp('trial-20261224\\.html#'+id+'$'));
  await expect(page.locator('#'+id+' h2')).toHaveText(title);
  await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
  await expect.poll(()=>page.locator('#'+id+' .chapter-body p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(18);
 }
});
