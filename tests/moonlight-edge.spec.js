const {test, expect}=require('@playwright/test');

for(const width of [320,390,1280]){
 test(`moonlight bookmark stays outside the text at ${width}px`,async({page,baseURL})=>{
  await page.setViewportSize({width,height:850});
  await page.route('https://**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort());
  await page.goto('books/liangzhongtiankong/#chapter-1',{waitUntil:'domcontentloaded'});
  const paragraph=page.locator('#chapter-1 .chapter-body p').filter({hasText:'爆破聲，一陣一陣地傳來'}).first();
  await paragraph.scrollIntoViewIfNeeded();
  const button=paragraph.locator('.moonlit-line-save');
  const collection=page.locator('.moonlit-bookmarks-link');
  await expect(button).toBeVisible();
  const measure=()=>paragraph.evaluate(p=>{
   const bounds=p.getBoundingClientRect(),b=p.querySelector('.moonlit-line-save'),hit=b.getBoundingClientRect();
   const range=document.createRange();range.selectNode(p.lastChild);
   const lines=Array.from(range.getClientRects(),line=>[line.left,line.top-bounds.top,line.width]);
   return {left:bounds.left,right:bounds.right,width:bounds.width,hitLeft:hit.left,hitRight:hit.right,hitWidth:hit.width,lines,viewport:innerWidth};
  });
  const initial=await measure();
  expect(initial.hitLeft).toBeGreaterThanOrEqual(initial.right-1);
  expect(initial.hitRight).toBeLessThanOrEqual(width+1);
  expect(initial.hitWidth).toBeGreaterThanOrEqual(24);
  await button.click();
  await expect(paragraph).toHaveClass(/moonlit-saved-line/);
  const saved=await measure();
  expect(saved.lines).toEqual(initial.lines);
  const focus=page.locator('.moonlit-reader-dock [data-act="focus"]');
  await page.locator('.reader-dock-settings summary').click();
  await focus.click();
  await expect(button).toBeHidden();
  await expect(collection).toBeHidden();
  expect((await measure()).width).toBe(initial.width);
  await focus.click();
  await expect(button).toBeVisible();
  await expect(collection).toBeVisible();
  await expect(paragraph).toHaveClass(/moonlit-saved-line/);
  await button.click();
  await expect(paragraph).not.toHaveClass(/moonlit-saved-line/);
 });
}
