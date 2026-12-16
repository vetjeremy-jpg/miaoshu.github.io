const {test,expect}=require('@playwright/test');
test('vault movement, undo, reload and a complete puzzle work',async({page})=>{await page.goto('games/crystal-vault/');await page.locator('[data-move="U"]').click();await expect(page.locator('#score')).toContainText('1 步');await page.locator('#undo').click();await expect(page.locator('#score')).toContainText('0 步');for(const k of 'UUURRDDD')await page.locator(`[data-move="${k}"]`).click();await expect(page.locator('#complete')).toBeVisible();await page.locator('#next').click();await expect(page.locator('#level')).toContainText('2 / 6');await page.reload();await expect(page.locator('#level')).toContainText('2 / 6');await page.locator('[data-level="5"]').click();for(const k of 'UUUUURRRRRRDDLUUDDLDULLLDRRRRDDR')await page.locator(`[data-move="${k}"]`).click();await expect(page.locator('#complete-title')).toContainText('全部打開');});
test('all six beam puzzles light their receptors through mirror rotation',async({page})=>{const {BEAMS}=await import('../games/arcade/puzzles.mjs');await page.goto('games/prism-garden/');for(let level=0;level<6;level++){for(let i=0;i<BEAMS[level].mirrors.length;i++){const mirror=page.locator('#mirror-'+i),label=await mirror.getAttribute('aria-label');const angle=label.includes('反斜線')?1:0;if(angle!==BEAMS[level].mirrors[i][2])await mirror.click();}await expect(page.locator('#complete')).toBeVisible();await page.locator('#next').click();}await expect(page.locator('#level')).toContainText('1/6');});
async function trainJourney(page,alarm){await page.goto('games/night-train/');const inspect=async id=>{await page.locator(`[data-object="${id}"]`).click();await expect(page.locator('#inspect')).toBeVisible();};const close=async()=>page.locator('#inspect-close').click();const item=async id=>page.locator(`[data-item="${id}"]`).click();await inspect('coat');await close();await item('key');await inspect('case');await close();await inspect('rack');await close();await item('magnet');await item('string');await item('hook');await inspect('seat');await close();await item('fuse');await inspect('panel');await page.locator('[data-switch="0"]').click();await page.locator('[data-switch="2"]').click();await close();await page.locator('[data-room="1"]').click();await inspect('table');await expect(page.locator('#inspect-text')).toContainText('先月亮');await close();await inspect('safe');for(const w of ['☾','★','≋'])await page.locator(`[data-word="${w}"]`).click();await close();if(alarm){await inspect('toolbox');await close();await item('wire');await inspect('alarm');await close();}await item('brass');await inspect('door');await close();await inspect('cabinet');await close();await item('lever');await inspect('console');for(const v of [28,70,50]){await page.locator('#pressure').fill(String(v));await page.locator('#lock-pressure').click();}await expect(page.locator('#complete')).toBeVisible();}
test('train supports full tool-combination escape, optional passenger rescue, both endings and save',async({page})=>{test.setTimeout(120000);await trainJourney(page,true);await expect(page.locator('#complete-title')).toContainText('全員平安');await page.reload();await expect(page.locator('#complete-title')).toContainText('全員平安');await page.locator('#next').click();await trainJourney(page,false);await expect(page.locator('#complete-title')).toContainText('寂靜月台');});
test('platform movement, star collection, jump, pause and save',async({page})=>{await page.goto('games/star-runner/');await page.locator('#start').click();await page.keyboard.down('ArrowRight');await page.waitForTimeout(650);await page.keyboard.up('ArrowRight');expect(Number(await page.locator('#platform').getAttribute('data-x'))).toBeGreaterThan(150);await expect(page.locator('#score')).toContainText('✦ 1/3');const y=Number(await page.locator('#platform').getAttribute('data-y'));await page.keyboard.press('Space');await page.waitForTimeout(140);expect(Number(await page.locator('#platform').getAttribute('data-y'))).toBeLessThan(y-20);await page.locator('#start').click();const x=await page.locator('#platform').getAttribute('data-x');await page.waitForTimeout(150);await expect(page.locator('#platform')).toHaveAttribute('data-x',x);await page.reload();await expect(page.locator('#score')).toContainText('✦ 1/3');});
for(const width of [320,375,390,430,1280])for(const route of ['crystal-vault','night-train','star-runner','prism-garden'])test(`${route} fits ${width}px without runtime errors`,async({page})=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width,height:844});await page.goto('games/'+route+'/');await expect(page.locator('#level')).not.toBeEmpty();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(route==='crystal-vault')await page.locator('[data-move="U"]').click();if(route==='prism-garden')await page.locator('#mirror-0').click();if(route==='night-train'){await page.locator('[data-object="coat"]').click();await expect(page.locator('#inspect')).toBeVisible();}if(route==='star-runner'){await page.locator('#jump').click();await expect(page.locator('#paused')).toBeHidden();}expect(errors).toEqual([]);});
test('the revamped hub exposes seven entry cards and links back home', async ({page}) => {
  await page.goto('games/');
  await expect(page.locator('[data-arcade-entry]')).toHaveCount(7);
  await expect(page.locator('#hall-home-top')).toHaveAttribute('href', '../');
  await expect(page.locator('#case-link')).toBeHidden();
  await expect(page.locator('#hall-gate-content')).toHaveAttribute('inert', '');
  await expect(page.locator('#hall-entry-note')).toBeVisible();
  await page.locator('#ring-entrance-label').click();
  await expect(page.locator('#case-link')).toBeHidden();
  await page.locator('#hall-entry').click();
  await page.locator('#case-link').click();
  await expect(page.locator('#game')).toBeVisible();
  await page.locator('#back').click();
  for (const route of ['street','crossing','radio','camera','rail','restoration']) {
    await expect(page.locator('#hall-entry')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#hall-gate-content')).not.toHaveAttribute('inert', '');
    await expect(page.locator('#hall-entry-note')).toBeHidden();
    await page.locator(`[data-arcade-entry][href="./${route}/"]`).click();
    await expect(page).toHaveURL(new RegExp(`/games/${route}/$`));
    if (route === 'street') await page.locator('#leave-overlay').click(); else await page.locator('a[href="../"]').first().click();
    await expect(page).toHaveURL(/\/games\/$/);
    await expect(page.locator('#hall-entry')).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('.clearing-cover')).not.toHaveClass(/rings-lit/);
    await expect(page.locator('#play-menu-title')).toBeFocused();
  }
});
for (const width of [320, 390]) test(`the hall has tappable homepage links at ${width}px`, async ({browser, baseURL}) => {
  const context=await browser.newContext({baseURL,viewport:{width,height:844},hasTouch:true});
  try {
    const page=await context.newPage();
    const home=new URL('./',baseURL).pathname;
    await page.goto('games/');
    await page.locator('.hall-mast').evaluate(el=>el.style.setProperty('--hall-safe-top','59px'));
    const top=page.getByRole('banner').getByRole('link',{name:'回喵叔首頁'});
    await expect(page.getByRole('link',{name:'回喵叔首頁',exact:true})).toHaveCount(1);
    const box=await top.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(69);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await top.tap();
    await expect.poll(()=>new URL(page.url()).pathname).toBe(home);
  } finally { await context.close(); }
});
test('game hall stays open when switching games on a phone and is sealed in a new tab', async ({browser,baseURL}) => {
  const context=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true});
  try {
    const page=await context.newPage();
    await page.goto('games/');
    await expect(page.locator('#hall-gate-content')).toHaveAttribute('inert','');
    await page.locator('#hall-entry').tap();
    for(const route of ['radio','crossing']){
      await page.locator(`[data-arcade-entry][href="./${route}/"]`).tap();
      await expect(page).toHaveURL(new RegExp(`/games/${route}/const {test,expect}=require('@playwright/test');
test('vault movement, undo, reload and a complete puzzle work',async({page})=>{await page.goto('games/crystal-vault/');await page.locator('[data-move="U"]').click();await expect(page.locator('#score')).toContainText('1 步');await page.locator('#undo').click();await expect(page.locator('#score')).toContainText('0 步');for(const k of 'UUURRDDD')await page.locator(`[data-move="${k}"]`).click();await expect(page.locator('#complete')).toBeVisible();await page.locator('#next').click();await expect(page.locator('#level')).toContainText('2 / 6');await page.reload();await expect(page.locator('#level')).toContainText('2 / 6');await page.locator('[data-level="5"]').click();for(const k of 'UUUUURRRRRRDDLUUDDLDULLLDRRRRDDR')await page.locator(`[data-move="${k}"]`).click();await expect(page.locator('#complete-title')).toContainText('全部打開');});
test('all six beam puzzles light their receptors through mirror rotation',async({page})=>{const {BEAMS}=await import('../games/arcade/puzzles.mjs');await page.goto('games/prism-garden/');for(let level=0;level<6;level++){for(let i=0;i<BEAMS[level].mirrors.length;i++){const mirror=page.locator('#mirror-'+i),label=await mirror.getAttribute('aria-label');const angle=label.includes('反斜線')?1:0;if(angle!==BEAMS[level].mirrors[i][2])await mirror.click();}await expect(page.locator('#complete')).toBeVisible();await page.locator('#next').click();}await expect(page.locator('#level')).toContainText('1/6');});
async function trainJourney(page,alarm){await page.goto('games/night-train/');const inspect=async id=>{await page.locator(`[data-object="${id}"]`).click();await expect(page.locator('#inspect')).toBeVisible();};const close=async()=>page.locator('#inspect-close').click();const item=async id=>page.locator(`[data-item="${id}"]`).click();await inspect('coat');await close();await item('key');await inspect('case');await close();await inspect('rack');await close();await item('magnet');await item('string');await item('hook');await inspect('seat');await close();await item('fuse');await inspect('panel');await page.locator('[data-switch="0"]').click();await page.locator('[data-switch="2"]').click();await close();await page.locator('[data-room="1"]').click();await inspect('table');await expect(page.locator('#inspect-text')).toContainText('先月亮');await close();await inspect('safe');for(const w of ['☾','★','≋'])await page.locator(`[data-word="${w}"]`).click();await close();if(alarm){await inspect('toolbox');await close();await item('wire');await inspect('alarm');await close();}await item('brass');await inspect('door');await close();await inspect('cabinet');await close();await item('lever');await inspect('console');for(const v of [28,70,50]){await page.locator('#pressure').fill(String(v));await page.locator('#lock-pressure').click();}await expect(page.locator('#complete')).toBeVisible();}
test('train supports full tool-combination escape, optional passenger rescue, both endings and save',async({page})=>{test.setTimeout(120000);await trainJourney(page,true);await expect(page.locator('#complete-title')).toContainText('全員平安');await page.reload();await expect(page.locator('#complete-title')).toContainText('全員平安');await page.locator('#next').click();await trainJourney(page,false);await expect(page.locator('#complete-title')).toContainText('寂靜月台');});
test('platform movement, star collection, jump, pause and save',async({page})=>{await page.goto('games/star-runner/');await page.locator('#start').click();await page.keyboard.down('ArrowRight');await page.waitForTimeout(650);await page.keyboard.up('ArrowRight');expect(Number(await page.locator('#platform').getAttribute('data-x'))).toBeGreaterThan(150);await expect(page.locator('#score')).toContainText('✦ 1/3');const y=Number(await page.locator('#platform').getAttribute('data-y'));await page.keyboard.press('Space');await page.waitForTimeout(140);expect(Number(await page.locator('#platform').getAttribute('data-y'))).toBeLessThan(y-20);await page.locator('#start').click();const x=await page.locator('#platform').getAttribute('data-x');await page.waitForTimeout(150);await expect(page.locator('#platform')).toHaveAttribute('data-x',x);await page.reload();await expect(page.locator('#score')).toContainText('✦ 1/3');});
for(const width of [320,375,390,430,1280])for(const route of ['crystal-vault','night-train','star-runner','prism-garden'])test(`${route} fits ${width}px without runtime errors`,async({page})=>{const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width,height:844});await page.goto('games/'+route+'/');await expect(page.locator('#level')).not.toBeEmpty();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);if(route==='crystal-vault')await page.locator('[data-move="U"]').click();if(route==='prism-garden')await page.locator('#mirror-0').click();if(route==='night-train'){await page.locator('[data-object="coat"]').click();await expect(page.locator('#inspect')).toBeVisible();}if(route==='star-runner'){await page.locator('#jump').click();await expect(page.locator('#paused')).toBeHidden();}expect(errors).toEqual([]);});
test('the revamped hub exposes seven entry cards and links back home', async ({page}) => {
  await page.goto('games/');
  await expect(page.locator('[data-arcade-entry]')).toHaveCount(7);
  await expect(page.locator('#hall-home-top')).toHaveAttribute('href', '../');
  await expect(page.locator('#case-link')).toBeHidden();
  await expect(page.locator('#hall-gate-content')).toHaveAttribute('inert', '');
  await expect(page.locator('#hall-entry-note')).toBeVisible();
  await page.locator('#ring-entrance-label').click();
  await expect(page.locator('#case-link')).toBeHidden();
  await page.locator('#hall-entry').click();
  await page.locator('#case-link').click();
  await expect(page.locator('#game')).toBeVisible();
  await page.locator('#back').click();
  for (const route of ['street','crossing','radio','camera','rail','restoration']) {
    await expect(page.locator('#hall-entry')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#hall-gate-content')).not.toHaveAttribute('inert', '');
    await expect(page.locator('#hall-entry-note')).toBeHidden();
    await page.locator(`[data-arcade-entry][href="./${route}/"]`).click();
    await expect(page).toHaveURL(new RegExp(`/games/${route}/$`));
    if (route === 'street') await page.locator('#leave-overlay').click(); else await page.locator('a[href="../"]').first().click();
    await expect(page).toHaveURL(/\/games\/$/);
    await expect(page.locator('#hall-entry')).toHaveAttribute('aria-expanded','true');
    await expect(page.locator('.clearing-cover')).not.toHaveClass(/rings-lit/);
    await expect(page.locator('#play-menu-title')).toBeFocused();
  }
});
for (const width of [320, 390]) test(`the hall has tappable homepage links at ${width}px`, async ({browser, baseURL}) => {
  const context=await browser.newContext({baseURL,viewport:{width,height:844},hasTouch:true});
  try {
    const page=await context.newPage();
    const home=new URL('./',baseURL).pathname;
    await page.goto('games/');
    await page.locator('.hall-mast').evaluate(el=>el.style.setProperty('--hall-safe-top','59px'));
    const top=page.getByRole('banner').getByRole('link',{name:'回喵叔首頁'});
    await expect(page.getByRole('link',{name:'回喵叔首頁',exact:true})).toHaveCount(1);
    const box=await top.boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(69);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await top.tap();
    await expect.poll(()=>new URL(page.url()).pathname).toBe(home);
  } finally { await context.close(); }
});
));
      await page.locator('a[href="../"]').first().tap();
      await expect(page).toHaveURL(/\/games\/$/);
      await expect(page.locator('#hall-entry')).toHaveAttribute('aria-expanded','true');
      await expect(page.locator('#hall-gate')).not.toHaveAttribute('data-sealed','');
      await expect(page.locator('.clearing-cover')).not.toHaveClass(/rings-lit/);
      await expect(page.locator('#play-menu-title')).toBeFocused();
    }
    const other=await context.newPage();
    await other.goto('games/');
    await expect(other.locator('#hall-gate-content')).toHaveAttribute('inert','');
  } finally { await context.close(); }
});
test('all new games remain playable when storage is denied',async({page})=>{await page.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('blocked')};Storage.prototype.setItem=()=>{throw Error('blocked')};});for(const route of ['crystal-vault','night-train','star-runner','prism-garden']){await page.goto('games/'+route+'/');if(route==='night-train')await page.locator('[data-object="coat"]').click();if(route==='star-runner')await page.locator('#jump').click();if(route==='crystal-vault')await page.locator('[data-move="U"]').click();if(route==='prism-garden')await page.locator('#mirror-0').click();await expect(page.locator('#save-note')).toContainText('無法存檔');}});

for (const width of [390, 1280]) test(`playable first moves and legacy entries at ${width}px`, async ({page}) => {
  await page.setViewportSize({width,height:844});
  const errors=[];
  page.on('pageerror', e => errors.push(e.message));
  const go=async (route) => {
    await page.goto('games/'+route);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  };
  await go('');
  await page.locator('#hall-entry').click();
  await page.locator('#case-link').click();
  await page.locator(".prologue .decision button").first().click();
  await page.getByRole('button',{name:/跟著查/}).click();
  await expect(page.locator('#dialog')).toBeVisible();
  await page.goto('games/harbor-crossing/');
  await expect(page).toHaveURL(/\/games\/crossing\/$/);
  await page.getByRole('button',{name:'濃霧航次',exact:true}).click();
  await expect(page.getByRole('button',{name:'濃霧航次',exact:true})).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'開船',exact:true}).click();
  await page.getByRole('button',{name:/探照燈/}).click();
  await expect(page.locator('#note')).toContainText(/左轉|浮標|航|燈/);
  await go('radio/');
  await page.locator('#first-tape').click();
  await expect(page.locator('#first-tape')).toContainText('第 2 格');
  await expect(page.locator('#sequence')).toContainText('此地呼號');
  await go('harbor-radio/');
  await page.locator('#start').click();
  await page.locator('#first-tape').click();
  await expect(page.locator('#power')).toContainText('6 ／ 7');
  await go('moon-frame/');
  await page.locator('#shoot').click();
  await expect(page.locator('#gallery')).toBeVisible();
  await go('rail-echo/');
  await page.locator('#go').click();
  await expect(page.locator('#run')).toBeVisible();
  await expect(page.locator('#result')).toBeVisible({timeout:12000});
  await go('moon-restoration/');
  await page.locator('.tile.guided').click();
  await page.locator('.tile.target').click();
  await expect(page.locator('#score')).toContainText('6 ／ 9');
  expect(errors).toEqual([]);
});
