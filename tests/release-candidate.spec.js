const { test, expect } = require('@playwright/test');

const PAGES = [
  { name:'home', path:'./', nav:'.topbar .navlinks' },
  { name:'gallery', path:'gallery/', nav:'.top nav' },
  { name:'about', path:'about/', nav:'.top nav' },
  { name:'fusheng', path:'books/fushengsuiyue/', nav:'.topbar .navlinks' },
  { name:'two-skies', path:'books/liangzhongtiankong/', nav:'.topbar .navlinks' }
];
const MOBILE=[320,375,390,430];

for (const item of PAGES) {
  for (const width of MOBILE) {
    test(`@p0 RC ${item.name} has no page overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({width,height:844});
      await page.goto(item.path,{waitUntil:'domcontentloaded'});
      await expect(page.locator(item.nav)).toBeVisible();
      const state=await page.evaluate(()=>({
        overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        manifest:document.querySelector('link[rel="manifest"]')?.getAttribute('href'),
        viewport:document.querySelector('meta[name="viewport"]')?.getAttribute('content')
      }));
      expect(state.overflow).toBeLessThanOrEqual(1);
      expect(state.manifest).toBeTruthy();
      expect(state.viewport).toContain('width=device-width');
    });
  }
}

test('@p0 RC gallery logo uses stable square geometry without high priority', async ({ page }) => {
  await page.goto('gallery/',{waitUntil:'domcontentloaded'});
  const logo=page.locator('.top .brand img');
  await expect(logo).toHaveAttribute('width','512');
  await expect(logo).toHaveAttribute('height','512');
  await expect(logo).toHaveAttribute('fetchpriority','auto');
});

for (const path of ['books/fushengsuiyue/','books/liangzhongtiankong/']) {
  test(`@p0 RC reader keeps audio and chapter navigation: ${path}`, async ({ page }) => {
    await page.goto(path,{waitUntil:'domcontentloaded'});
    await expect(page.getByRole('link',{name:/開啟朗讀功能/})).toBeVisible();
    await expect(page.locator('.chapter-nav').first()).toBeVisible();
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  });
}


// Keep the mobile constellation itself visible; a fallback list alone is not a star map.
for (const width of MOBILE) {
  test(`@p0 RC works constellation renders and links on ${width}px mobile`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('works/', { waitUntil: 'domcontentloaded' });
    const map = page.locator('#star-map');
    await expect(map).toBeVisible();
    await expect(map.locator('.theme-node')).toHaveCount(6);
    expect(await map.locator('.work-node').count()).toBeGreaterThanOrEqual(19);
    expect(await map.locator('#star-lines line').count()).toBeGreaterThan(0);
    const novel = map.locator('.work-node[data-id="rain-stops-i-remain"] a');
    await expect(novel).toBeVisible();
    await expect(novel).toHaveAttribute('href', '../books/rain-stops-i-remain/');
    const geometry = await novel.evaluate(link => {
      const item = link.getBoundingClientRect();
      const outer = document.getElementById('star-map').getBoundingClientRect();
      return { within: item.left >= outer.left - 1 && item.right <= outer.right + 1,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    expect(geometry.within, 'work star is not clipped horizontally').toBeTruthy();
    expect(geometry.overflow, 'no horizontal page scroll').toBeLessThanOrEqual(1);
    await page.locator('#star-filters button[data-filter="human"]').click();
    await expect(map.locator('.work-node[data-id="rain-stops-i-remain"]')).toHaveClass(/is-related/);
    await expect(map.locator('#star-lines line[data-theme="human"][data-work="rain-stops-i-remain"]')).toHaveClass(/is-related/);
    await expect(page.locator('.mobile-reading-index')).not.toHaveAttribute('open', '');
  });
}

test('@p0 RC desktop works constellation remains visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('works/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#star-map')).toBeVisible();
  await expect(page.locator('.work-node[data-id="rain-stops-i-remain"] a')).toBeVisible();
});


// Both cases share these four original scene plates and localized effects.
for (const reducedMotion of ['reduce','no-preference']) {
 test(`@p0 RC harbor natural scene effects at 390px (${reducedMotion})`,async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion});
  await page.goto('games/',{waitUntil:'domcontentloaded'});
  await page.locator('#hall-entry').click();
  await page.locator('#harbor-picker').click();
  const names=['消失的第八封信','銀幕上第二道影子'];
  for (let i=0;i<names.length;i++) {
   await page.locator('.case-file').filter({hasText:names[i]}).getByRole('button').click();
   const opening=page.locator('.opening-art');
   await expect(opening).toHaveAttribute('data-room',i===0?'0':'3');
   await page.locator('.prologue .decision button').first().click();
   for(let room=0;room<4;room++){
    await page.locator(`[data-room-button="${room}"]`).click();
    const scene=page.locator('.investigation .scene');
    await expect(scene).toHaveAttribute('data-room',String(room));
    if(room!==3){
     await expect(scene.locator('.harbor-drop')).toHaveCount([18,64,22][room]);
     const rain=await scene.locator('.harbor-drop').first().evaluate(e=>({height:parseFloat(getComputedStyle(e).height),sceneHeight:e.closest('.scene').clientHeight,animation:getComputedStyle(e).animationName}));
     expect(rain.height/rain.sceneHeight).toBeLessThan(.08);
     expect(rain.animation).toBe('harborWindRain');
     if(room===0)expect(await scene.locator('.harbor-rain').evaluate(e=>getComputedStyle(e).clipPath)).toContain('polygon');
     if(room===2)expect(await scene.locator('.harbor-rain').evaluate(e=>getComputedStyle(e).maskImage)).toContain('data:image/svg+xml');
     if(room===1&&reducedMotion==='reduce')await expect(scene.locator('.harbor-lamp').first()).toBeHidden();
    }else{
     const faces=scene.locator('.harbor-reel-face');
     await expect(faces).toHaveCount(2);
     await expect(faces.nth(0)).toBeVisible();await expect(faces.nth(1)).toBeVisible();
     const before=await faces.evaluateAll(es=>es.map(e=>getComputedStyle(e).transform));
     await expect.poll(async()=>faces.evaluateAll((es,previous)=>es.map((e,i)=>getComputedStyle(e).animationName==='harborReel'&&getComputedStyle(e).animationPlayState==='running'&&getComputedStyle(e).transform!==previous[i]),before)).toEqual([true,true]);
    }
   }
   await page.locator('#back').click();
  }
 });
}
