const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { name:'320', width:320, height:720 },
  { name:'375', width:375, height:812 },
  { name:'390', width:390, height:844 },
  { name:'430', width:430, height:932 },
  { name:'700', width:700, height:900 },
  { name:'701', width:701, height:900 },
  { name:'768', width:768, height:1024 },
  { name:'1024', width:1024, height:768 },
  { name:'1440', width:1440, height:900 }
];

async function open(page, vp) {
  await page.setViewportSize({ width:vp.width, height:vp.height });
  await page.goto('./', { waitUntil:'domcontentloaded' });
  await expect(page.locator('h1')).toContainText('故事');
}

test.describe('Moonlit homepage editorial rhythm', () => {
  for (const vp of VIEWPORTS) {
    test(`${vp.name}px keeps editorial hierarchy and safe geometry`, async ({ page }) => {
      await open(page, vp);
      const m = await page.evaluate(() => {
        const box = sel => {
          const el=document.querySelector(sel); if(!el) return null;
          const r=el.getBoundingClientRect(); return {top:r.top,bottom:r.bottom,width:r.width,height:r.height};
        };
        const nav=[...document.querySelectorAll('.topbar .navlinks>a')];
        return {
          bodyOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
          hero:box('.hero'), tonight:box('#tonight'), featured:box('#featured'), book:box('#book'),
          transitions:[...document.querySelectorAll('.editorial-transition')].map(x=>box('.editorial-transition:nth-of-type('+( [...x.parentElement.children].filter(y=>y.classList?.contains('editorial-transition')).indexOf(x)+1 )+')')),
          navCount:nav.length,
          heroText:document.querySelector('.hero-lede')?.textContent.trim(),
          tonightTitle:document.querySelector('#tonight-title')?.textContent.trim(),
          closing:document.querySelector('#moonlit-closing-title')?.textContent.trim(),
          cards:[...document.querySelectorAll('#tonight .tonight-grid article')].map(x=>getComputedStyle(x).borderRadius),
          directory:[...document.querySelectorAll('#featured .moonlit-entry')].map(x=>getComputedStyle(x).gridTemplateColumns)
        };
      });
      expect(m.bodyOverflow).toBeLessThanOrEqual(1);
      expect(m.navCount).toBe(11);
      expect(m.heroText).toContain('讀原創小說');
      expect(m.heroText).toContain('攝影與影像');
      expect(m.tonightTitle).toBe('今夜三選');
      expect(m.closing).toBe('今晚讀到這裡。');
      expect(m.hero.bottom).toBeLessThan(m.tonight.top);
      expect(m.tonight.bottom).toBeLessThan(m.featured.top);
      expect(m.featured.bottom).toBeLessThan(m.book.top);
      expect(m.cards.every(v => parseFloat(v) <= 1)).toBeTruthy();
      expect(m.directory.length).toBe(3);
    });
  }

  test('430/431 phone-to-continuity handoff stays stable', async ({ page }) => {
    const states=[];
    for (const width of [430,431]) {
      await page.setViewportSize({ width, height:932 });
      await page.goto('./', { waitUntil:'domcontentloaded' });
      states.push(await page.evaluate(() => {
        const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {left:r.left,right:r.right,width:r.width}};
        const nav=document.querySelector('.topbar .navlinks');
        return {
          width:innerWidth,
          overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
          tonight:rect('#tonight'),
          featured:rect('#featured'),
          book:rect('#book'),
          navScrollable:nav.scrollWidth>nav.clientWidth,
          firstVisible:(()=>{const a=nav.querySelector('a'),r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();return r.right>n.left&&r.left<n.right})()
        };
      }));
    }
    for (const state of states) {
      expect(state.overflow, state.width+'px page overflow').toBeLessThanOrEqual(1);
      expect(state.firstVisible, state.width+'px first navigation entry').toBeTruthy();
      expect(state.tonight.width).toBeGreaterThan(0);
      expect(state.featured.width).toBeGreaterThan(0);
      expect(state.book.width).toBeGreaterThan(0);
    }
    expect(states[0].navScrollable, '430px keeps compact navigation rail').toBeTruthy();
    expect(states[1].navScrollable, '431px remains safely scrollable until the 700px rail handoff').toBeTruthy();
    for (const section of ['tonight','featured','book']) {
      expect(Math.abs(states[0][section].left-states[1][section].left), section+' left edge at 430/431').toBeLessThanOrEqual(12);
      expect(Math.abs(states[0][section].right-states[1][section].right), section+' right edge at 430/431').toBeLessThanOrEqual(12);
    }
  });

  test('700/701 breakpoint handoff stays geometrically continuous', async ({ page }) => {
    const states=[];
    for (const width of [700,701]) {
      await page.setViewportSize({ width, height:900 });
      await page.goto('./', { waitUntil:'domcontentloaded' });
      states.push(await page.evaluate(() => {
        const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {width:r.width,left:r.left,right:r.right}};
        const nav=document.querySelector('.topbar .navlinks');
        return {
          width:innerWidth,
          overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
          tonight:rect('#tonight'),
          featured:rect('#featured'),
          book:rect('#book'),
          navOverflow:nav.scrollWidth-nav.clientWidth,
          navLinks:[...nav.querySelectorAll(':scope>a')].every(a=>{const r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();return r.right>n.left&&r.left<n.right})
        };
      }));
    }
    for (const state of states) {
      expect(state.overflow, state.width+'px page overflow').toBeLessThanOrEqual(1);
      expect(state.navOverflow, state.width+'px nav overflow').toBeLessThanOrEqual(1);
      expect(state.navLinks, state.width+'px navigation visibility').toBeTruthy();
      expect(state.tonight.width).toBeGreaterThan(0);
      expect(state.featured.width).toBeGreaterThan(0);
      expect(state.book.width).toBeGreaterThan(0);
    }
    for (const section of ['tonight','featured','book']) {
      expect(Math.abs(states[0][section].left-states[1][section].left), section+' left edge handoff').toBeLessThanOrEqual(12);
      expect(Math.abs(states[0][section].right-states[1][section].right), section+' right edge handoff').toBeLessThanOrEqual(12);
    }
  });

  test('375/390 mobile rhythm deliberately differs from uniform section spacing', async ({ page }) => {
    for (const width of [375,390]) {
      await page.setViewportSize({ width, height:844 });
      await page.goto('./', { waitUntil:'domcontentloaded' });
      const gaps=await page.evaluate(() => {
        const r=s=>document.querySelector(s).getBoundingClientRect();
        const hero=r('.hero'), t1=r('main>.editorial-transition:first-child'), tonight=r('#tonight');
        const t2=r('#tonight + .editorial-transition'), featured=r('#featured');
        return [t1.top-hero.bottom, tonight.top-t1.bottom, t2.top-tonight.bottom, featured.top-t2.bottom];
      });
      const rounded=gaps.map(v=>Math.round(v));
      expect(new Set(rounded).size, `${width}px should not collapse to one repeated gap`).toBeGreaterThan(1);
    }
  });

  test('approved 320/375/390/430 retention contract stays intact', async ({ page }) => {
    const expected={
      320:{comment:280}, 375:{comment:300}, 390:{comment:300}, 430:{comment:340}
    };
    for (const width of [320,375,390,430]) {
      await page.setViewportSize({ width, height:932 });
      await page.goto('./', { waitUntil:'domcontentloaded' });
      const state=await page.evaluate(() => {
        const comment=document.querySelector('#community .reader-comment-frame');
        const support=document.querySelector('#support');
        const closing=document.querySelector('.moonlit-closing');
        const newsletter=document.querySelector('#newsletter');
        return {
          commentDisplay:getComputedStyle(comment).display,
          commentMax:Math.round(parseFloat(getComputedStyle(comment).maxHeight)),
          supportBeforeNewsletter:support.getBoundingClientRect().top < newsletter.getBoundingClientRect().top,
          prematureNewsletterCtas:[...document.querySelectorAll('#support a,#support button,.moonlit-closing a,.moonlit-closing button')].filter(x=>/訂閱月光來信/.test(x.textContent||'')).length,
          newsletterButtons:[...newsletter.querySelectorAll('button[type="submit"]')].filter(x=>getComputedStyle(x).display!=='none').length,
          breathingDisplay:getComputedStyle(document.querySelector('.moonlit-breathing-quote')).display
        };
      });
      expect(state.commentDisplay, width+'px comment preview visible').not.toBe('none');
      expect(state.commentMax, width+'px comment preview height').toBe(expected[width].comment);
      expect(state.supportBeforeNewsletter, width+'px support before newsletter').toBeTruthy();
      expect(state.prematureNewsletterCtas, width+'px no premature newsletter CTA').toBe(0);
      expect(state.newsletterButtons, width+'px one newsletter submit').toBe(1);
      expect(state.breathingDisplay, width+'px legacy breathing quote hidden').toBe('none');
    }
  });

  test('320/375/390/430 primary interaction contract stays usable', async ({ page }) => {
    for (const width of [320,375,390,430]) {
      await page.setViewportSize({ width, height:932 });
      await page.goto('./', { waitUntil:'domcontentloaded' });

      const hero=page.locator('.hero-primary');
      await expect(hero).toHaveAttribute('href','#tonight');
      await expect(hero).toBeVisible();

      const tonight=page.locator('#tonight .tonight-grid article > a');
      await expect(tonight).toHaveCount(3);
      await expect(tonight.nth(0)).toHaveAttribute('href','books/rain-stops-i-remain/');
      await expect(tonight.nth(1)).toHaveAttribute('href','books/jiankangjie-tingquanyin/comic/');
      await expect(tonight.nth(2)).toHaveAttribute('href','gallery/#album-street-daylight');

      const support=page.locator('#support');
      await support.scrollIntoViewIfNeeded();
      await expect(page.locator('#like-site')).toBeVisible();
      await expect(page.locator('#like-site')).toHaveAttribute('aria-pressed',/^(true|false)$/);
      await expect(page.locator('#save-site')).toBeVisible();

      const newsletter=page.locator('#newsletter');
      await newsletter.scrollIntoViewIfNeeded();
      const email=page.locator('#moonlit-email');
      const submit=newsletter.locator('button[type="submit"]');
      await expect(email).toBeVisible();
      await expect(email).toHaveAttribute('type','email');
      await expect(email).toHaveAttribute('required','');
      await expect(submit).toHaveCount(1);
      await expect(submit).toBeVisible();

      const geometry=await page.evaluate(() => ({
        overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        premature:[...document.querySelectorAll('#support a,#support button,.moonlit-closing a,.moonlit-closing button')].filter(x=>/訂閱月光來信/.test(x.textContent||'')).length
      }));
      expect(geometry.overflow, width+'px page overflow').toBeLessThanOrEqual(1);
      expect(geometry.premature, width+'px premature newsletter CTA').toBe(0);
    }
  });

  test('editorial CSS remains before mobile-safety in source order', async ({ page }) => {
    await open(page, VIEWPORTS[2]);
    const hrefs=await page.locator('link[rel="stylesheet"]').evaluateAll(xs=>xs.map(x=>x.getAttribute('href')||''));
    expect(hrefs.findIndex(x=>x.includes('homepage-editorial.css'))).toBeLessThan(hrefs.findIndex(x=>x.includes('mobile-safety.css')));
  });
});

test('homepage has one explicit emotional closing and a quieter support strip', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('./', { waitUntil:'domcontentloaded' });
  await expect(page.locator('#support .section-title')).toBeHidden();
  await expect(page.locator('.moonlit-closing h2')).toHaveCount(1);
  await expect(page.locator('.moonlit-breathing-quote')).toBeHidden();
  await expect(page.locator('#newsletter')).toBeVisible();
  const order=await page.evaluate(()=>['#community','#support','.moonlit-closing','#newsletter'].map(s=>document.querySelector(s).getBoundingClientRect().top+scrollY));
  expect(order).toEqual([...order].sort((a,b)=>a-b));
});


test('editorial stylesheet stays within the current technical-debt budget', async ({ request }) => {
  const response=await request.get('assets/homepage-editorial.css');
  expect(response.ok()).toBeTruthy();
  const css=await response.text();
  const important=(css.match(/!important/g)||[]).length;
  const media=(css.match(/@media/g)||[]).length;
  expect(important, 'do not grow the current editorial !important baseline').toBeLessThanOrEqual(342);
  expect(media, 'do not grow the current editorial media-block baseline').toBeLessThanOrEqual(41);
  expect(css.length, 'keep the editorial layer from growing unchecked').toBeLessThanOrEqual(33500);
});


test('homepage video player loads only after a reader activates it', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  const players = /youtube-nocookie\.com\/embed/;
  const requests = [];
  await page.route(players, route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType:'text/html', body:'<!doctype html><p>Player</p>' });
  });
  await page.route('https://i.ytimg.com/vi/**/maxresdefault.jpg',route=>route.fulfill({
    contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#26445a"/></svg>'
  }));
  const catalogue = await page.request.get('videos/');
  expect(catalogue.ok()).toBeTruthy();
  const firstId = (await catalogue.text()).match(/class="video-pick"[^>]*data-video="([^"]+)"/)?.[1];
  expect(firstId).toMatch(/^[A-Za-z0-9_-]{11}$/);
  await page.goto('./', { waitUntil:'domcontentloaded' });
  for (const [container, provider] of [
    ['.moonlit-video-primary-media', /youtube-nocookie\.com/]
  ]) {
    const section = page.locator(container);
    const trigger = section.getByRole('link');
    await trigger.scrollIntoViewIfNeeded();
    await expect(trigger).toHaveAttribute('href','https://www.youtube.com/watch?v='+firstId);
    const poster = trigger.locator('img');
    await expect(poster).toHaveAttribute('src','https://i.ytimg.com/vi/'+firstId+'/maxresdefault.jpg');
    await expect(poster).toHaveAttribute('loading','lazy');
    await expect.poll(()=>poster.evaluate(img=>img.naturalWidth)).toBeGreaterThan(0);
    await expect(poster).toHaveCSS('object-fit','cover');
    await expect(poster).toHaveCSS('object-position','50% 50%');
    await expect(poster).toHaveAttribute('fetchpriority','low');
    const mobileFrame=await trigger.boundingBox();
    const mobilePoster=await poster.boundingBox();
    expect(Math.abs(mobileFrame.width/mobileFrame.height-9/16)).toBeLessThan(.015);
    expect(mobileFrame.width).toBeGreaterThan(250);
    expect(Math.abs(mobilePoster.width-mobileFrame.width)).toBeLessThan(3);
    expect(Math.abs(mobilePoster.height-mobileFrame.height)).toBeLessThan(3);
    await page.setViewportSize({width:1280,height:900});
    await trigger.scrollIntoViewIfNeeded();
    const desktopFrame=await trigger.boundingBox();
    expect(Math.abs(desktopFrame.width/desktopFrame.height-9/16)).toBeLessThan(.015);
    expect(desktopFrame.width).toBeGreaterThan(200);
    await page.setViewportSize({width:390,height:844});
    await trigger.scrollIntoViewIfNeeded();
    await expect(section.locator('iframe')).toHaveCount(0);
    expect(requests.filter(url => provider.test(url))).toEqual([]);
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(section.locator('iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/'+firstId);
    await expect.poll(() => requests.filter(url => provider.test(url)).length).toBe(1);
  }
});

test('homepage image priority and intrinsic geometry stay stable', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('./', { waitUntil:'domcontentloaded' });
  const contract=await page.evaluate(() => {
    const logo=document.querySelector('.topbar .brand img');
    const featured=document.querySelector('#featured .featured-visual img');
    const album=[...document.querySelectorAll('#miaoshu-album img')];
    return {
      logo:{width:logo?.getAttribute('width'),height:logo?.getAttribute('height'),priority:logo?.getAttribute('fetchpriority'),ratio:getComputedStyle(logo).aspectRatio},
      featured:{width:featured?.getAttribute('width'),height:featured?.getAttribute('height'),loading:featured?.getAttribute('loading'),priority:featured?.getAttribute('fetchpriority')},
      album:album.map(img=>({width:img.getAttribute('width'),height:img.getAttribute('height'),loading:img.getAttribute('loading'),priority:img.getAttribute('fetchpriority')})),
      high:[...document.querySelectorAll('img[fetchpriority="high"]')].length
    };
  });
  expect(contract.logo.width).toBe('512');
  expect(contract.logo.height).toBe('512');
  expect(contract.logo.priority).toBe('auto');
  expect(contract.logo.ratio).toBe('1 / 1');
  expect(contract.high).toBe(0);
  expect(contract.featured).toEqual({width:'1086',height:'1448',loading:'lazy',priority:'low'});
  expect(contract.album).toHaveLength(2);
  expect(contract.album.every(x=>x.width==='1086'&&x.height==='1448'&&x.loading==='lazy'&&x.priority==='low')).toBeTruthy();
});


test('image viewing stays proximity driven while first-click controls load immediately', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('./', { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(2600);
  await expect(page.locator('script[src*="photo-viewer.js"]')).toHaveCount(0);
  await expect(page.locator('script[src*="moonlit-experience.js"]')).toHaveCount(1);
  await page.locator('#featured').scrollIntoViewIfNeeded();
  await expect.poll(async()=>page.locator('script[src*="photo-viewer.js"]').count()).toBe(1);
  await expect.poll(async()=>page.locator('script[src*="moonlit-experience.js"]').count()).toBe(1);
});

test('support likes stay outside the initial network path', async ({ page }) => {
  const likeRequests=[];
  page.on('request',req=>{if(req.url().includes('/api/likes'))likeRequests.push(req.url())});
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('./', { waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1800);
  expect(likeRequests).toHaveLength(0);
});


test('service worker shell versions match current homepage assets', async ({ request }) => {
  const sw=await (await request.get('sw.js')).text();
  const html=await (await request.get('./')).text();
  expect(sw).toMatch(/const CACHE=['"]moonlit-shell-v\d+['"]/);
  const shell=sw.match(/const SHELL=\[([\s\S]*?)\];/)[1];
  const assets=[...shell.matchAll(/SCOPE\+['"]([^'"]+\?v=[^'"]+)['"]/g)].map(match=>match[1]);
  expect(assets.length).toBeGreaterThanOrEqual(4);
  for(const asset of assets)expect(html,asset+' agrees with homepage').toContain(asset);
  const loader=html.match(/src="(assets\/moonlit-home-loader\.js\?v=[^"]+)"/)[1];
  const loaderSource=await (await request.get(loader)).text();
  const idle=html.match(/assets\/moonlit-home-idle\.js\?v=[^'"]+/)[0];
  expect(sw).toContain(idle);
});

for (const width of [320,393,768,1280]) {
 test(`bookshelf starts with two rows of three at ${width}px`, async ({page}) => {
  await page.setViewportSize({width,height:900});
  await page.goto('./#book',{waitUntil:'load'});
  const shelf=page.locator('#novel-shelf-grid > .novel-card:visible');
  await expect(shelf).toHaveCount(6);
  const layout=await shelf.evaluateAll(cards=>cards.reduce((rows,card)=>{
   const y=Math.round(card.getBoundingClientRect().top);
   rows[y]=(rows[y]||0)+1;
   return rows;
  },{}));
  expect(Object.values(layout)).toEqual([3,3]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const toggle=page.locator('#show-all-novels');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(shelf).toHaveCount(15);
  await toggle.click();
  await expect(shelf).toHaveCount(6);
 });
}

test('series site entrances are visible and reciprocal on the homepage',async({page})=>{
  for(const width of [320,375,390,430,1440]){
    await page.setViewportSize({width,height:width<700?844:900});
    await page.goto('./',{waitUntil:'domcontentloaded'});
    const network=page.getByRole('navigation',{name:'喵叔其他網站'});
    const links=network.getByRole('link');
    await expect(links).toHaveCount(2);
    await expect(network.getByRole('link',{name:'喵叔寫作工坊'})).toBeVisible();
    await expect(network.getByRole('link',{name:'喵叔的吃喝玩樂情報'})).toBeVisible();
    const state=await network.evaluate(nav=>{
      const boxes=[...nav.querySelectorAll('a')].map(a=>{const r=a.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}});
      return {boxes,header:document.querySelector('.topbar').getBoundingClientRect().bottom,hero:document.querySelector('header.hero').getBoundingClientRect().top,viewport:innerHeight,width:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    });
    expect(state.overflow,width+'px horizontal page overflow').toBeLessThanOrEqual(1);
    for(const b of state.boxes){
      expect(b.height,width+'px touch target').toBeGreaterThanOrEqual(44);
      expect(b.top).toBeGreaterThanOrEqual(state.header-1);
      expect(b.bottom).toBeLessThanOrEqual(state.hero+1);
      expect(b.bottom).toBeLessThanOrEqual(state.viewport);
      expect(b.left).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(state.width+1);
    }
    await expect(page.locator('.topbar .navlinks > a')).toHaveCount(11);
    await expect(page.locator('.homepage-shortcuts > a')).toHaveCount(6);
  }
  const network=page.getByRole('navigation',{name:'喵叔其他網站'});
  await network.getByRole('link',{name:'喵叔寫作工坊'}).click();
  await expect(page).toHaveURL(/\/writing-workshop\/$/);
  await expect(page.locator('.network-shortcuts a[href="../"]')).toBeVisible();
  await expect(page.locator('.network-shortcuts a[href="../fun-guide/"]')).toBeVisible();
  await page.locator('.network-shortcuts a[href="../"]').click();
  await expect(page.getByRole('navigation',{name:'喵叔其他網站'})).toBeVisible();
  await page.getByRole('navigation',{name:'喵叔其他網站'}).getByRole('link',{name:'喵叔的吃喝玩樂情報'}).click();
  await expect(page).toHaveURL(/\/fun-guide\/$/);
  await expect(page.locator('.sister-sites a[href="../"]')).toBeVisible();
  await expect(page.locator('.sister-sites a[href="../writing-workshop/"]')).toBeVisible();
});

test('homepage portrait keeps a full cover if max-resolution poster is unavailable', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://i.ytimg.com/vi/**/maxresdefault.jpg',route=>route.fulfill({
    contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"/>'
  }));
  await page.route('https://i.ytimg.com/vi/**/hqdefault.jpg',route=>route.fulfill({
    contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360"><rect width="480" height="360" fill="#26445a"/></svg>'
  }));
  await page.goto('./',{waitUntil:'domcontentloaded'});
  const poster=page.locator('.moonlit-video-launch img');
  await poster.scrollIntoViewIfNeeded();
  await expect(poster).toHaveAttribute('src',/hqdefault\.jpg$/);
  await expect.poll(()=>poster.evaluate(img=>img.naturalWidth)).toBe(480);
  await expect(poster).toHaveCSS('object-fit','cover');
});
