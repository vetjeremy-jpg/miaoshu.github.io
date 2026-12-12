const {test,expect}=require('@playwright/test');
const items=[{bookId:'rain-stops-i-remain',pid:'chapter-1-p1',title:'雨停以後，我還在',text:'第一束月光',url:'/miaoshu.github.io/books/rain-stops-i-remain/#chapter-1-p1',savedAt:2},{bookId:'wuxiyue',pid:'chapter-1-p2',title:'烏溪月',text:'第二束月光',url:'/miaoshu.github.io/books/wuxiyue/#chapter-1-p2',savedAt:'invalid-date'}];
async function open(page){await page.addInitScript(items=>{localStorage.setItem('moonlit-bookmark-details',JSON.stringify(items));for(const x of items)localStorage.setItem('moonlit-lines-'+x.bookId,JSON.stringify([x.pid]))},items);await page.goto('bookmarks/',{waitUntil:'domcontentloaded'});await expect(page.locator('.bookmark')).toHaveCount(2)}
test('invalid dates do not hide the collection and removal can be undone',async({page})=>{await open(page);await page.getByRole('button',{name:'移除這束月光',exact:true}).first().click();await expect(page.locator('.bookmark')).toHaveCount(1);await page.getByRole('button',{name:'復原移除',exact:true}).click();await expect(page.locator('.bookmark')).toHaveCount(2);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('moonlit-lines-rain-stops-i-remain')))).toContain('chapter-1-p1')});
test('storage failure leaves the saved item visible and persistent',async({page})=>{await open(page);await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('denied')}});await page.getByRole('button',{name:'移除這束月光',exact:true}).first().click();await expect(page.locator('.bookmark')).toHaveCount(2);await expect(page.getByRole('status')).toContainText('無法儲存變更');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('moonlit-bookmark-details')).length)).toBe(2)});
test('removal retains bookmarks added since the page was opened',async({page})=>{await open(page);await page.evaluate(()=>{const data=JSON.parse(localStorage.getItem('moonlit-bookmark-details'));data.push({...data[0],pid:'chapter-2-p9',text:'另一分頁新增的月光'});localStorage.setItem('moonlit-bookmark-details',JSON.stringify(data))});await page.getByRole('button',{name:'移除這束月光',exact:true}).first().click();await expect(page.locator('.bookmark')).toHaveCount(2);await expect(page.locator('#list')).toContainText('另一分頁新增的月光')});
test('reader refreshes removed line markers after returning from the collection',async({page})=>{await page.goto('books/rain-stops-i-remain/',{waitUntil:'domcontentloaded'});const p=page.locator('#chapter-1 .chapter-body p').first();await p.scrollIntoViewIfNeeded();await p.locator('.moonlit-line-save').click();await expect(p).toHaveClass(/moonlit-saved-line/);await page.goto('bookmarks/');await page.getByRole('button',{name:'移除這束月光',exact:true}).click();await page.goBack();await expect(page.locator('#chapter-1 .chapter-body p').first()).not.toHaveClass(/moonlit-saved-line/)});
test('reader does not pretend to save when local storage is denied',async({page})=>{await page.goto('books/rain-stops-i-remain/',{waitUntil:'domcontentloaded'});const p=page.locator('#chapter-1 .chapter-body p').first();await p.scrollIntoViewIfNeeded();await expect(p.locator('.moonlit-line-save')).toBeVisible();await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('denied')}});await p.locator('.moonlit-line-save').click();await expect(p).not.toHaveClass(/moonlit-saved-line/);await expect(page.locator('[role="status"]').filter({hasText:'無法儲存收藏'})).toBeVisible()});
test('new novel photography entry opens the actual gallery',async({page})=>{await page.goto('books/rain-stops-i-remain/',{waitUntil:'domcontentloaded'});await page.getByRole('navigation',{name:'網站導覽',exact:true}).getByRole('link',{name:'攝影',exact:true}).click();await expect(page).toHaveURL(/\/gallery\/$/)});

test('revised books return to stable paragraphs or the original chapter without losing the quote', async ({page})=>{
  const bookId='fushengsuiyue';
  await page.goto('bookmarks/',{waitUntil:'domcontentloaded'});
  const canonical=new URL('../books/'+bookId+'/',page.url()).pathname;
  const kept={bookId,pid:'chapter-15-p272',title:'浮生歲月',text:'（全書完）',url:canonical+'#chapter-15-p272',savedAt:3};
  const removed={bookId,pid:'chapter-8-p130',title:'浮生歲月',text:'修訂前收藏的原句',url:canonical+'#chapter-8-p130',savedAt:2};
  await page.evaluate(({bookId,kept,removed})=>{
    localStorage.setItem('moonlit-lines-'+bookId,JSON.stringify([kept.pid,removed.pid]));
    localStorage.setItem('moonlit-bookmark-details',JSON.stringify([kept,removed]));
  },{bookId,kept,removed});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.bookmark').filter({hasText:kept.text}).getByRole('link').click();
  await expect(page.locator('#'+kept.pid)).toHaveClass(/moonlit-saved-line/);
  await expect(page.locator('#'+kept.pid)).toContainText(kept.text);
  await page.goBack();
  await page.locator('.bookmark').filter({hasText:removed.text}).getByRole('link').click();
  await expect(page.locator('#'+removed.pid)).toHaveCount(0);
  await expect(page.locator('[role=status]').filter({hasText:'這一段已修訂'})).toBeVisible();
  await expect(page.locator('#chapter-8 h2')).toBeFocused();
  const line=page.locator('#chapter-8-r20261212-p1-new');
  await line.locator('.moonlit-line-save').click();
  await page.goto('bookmarks/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('.bookmark').filter({hasText:removed.text})).toBeVisible();
  await page.locator('.bookmark').filter({hasText:'何文遠領到薪水那天'}).getByRole('link').click();
  await expect(line).toBeFocused();
  await expect(line).toHaveClass(/moonlit-saved-line/);
  await line.locator('.moonlit-line-save').click();
  await expect(line).not.toHaveClass(/moonlit-saved-line/);
});
