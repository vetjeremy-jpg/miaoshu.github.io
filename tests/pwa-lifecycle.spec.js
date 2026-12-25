const { test, expect } = require('@playwright/test');

async function resetMoonlitPwa(page) {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.map(registration => registration.unregister()));
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('moonlit-')).map(key => caches.delete(key)));
  });
}

async function waitForControl(page) {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise(resolve => {
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
        setTimeout(resolve, 5000);
      });
    }
    return { scope: registration.scope, controlled: Boolean(navigator.serviceWorker.controller) };
  });
}

test.describe('Moonlit PWA lifecycle', () => {
  test('P0 registers, controls and creates canonical caches @p0', async ({ page }) => {
    await resetMoonlitPwa(page);
    await page.reload({ waitUntil: 'load' });
    const state = await waitForControl(page);
    expect(state.scope).toBe(new URL('./', page.url()).href);
    expect(state.controlled).toBe(true);

    // The page cache is intentionally lazy: exercise one controlled navigation.
    await page.reload({ waitUntil: 'domcontentloaded' });
    const keys = await page.evaluate(() => caches.keys());
    expect(keys.filter(key => key.startsWith('moonlit-shell-'))).toHaveLength(1);
    expect(keys.filter(key => key.startsWith('moonlit-pages-'))).toHaveLength(1);
  });


  test('P0 keeps novel navigation inside the controlled Moonlit scope @p0', async ({ page }) => {
    await resetMoonlitPwa(page);
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    const assertControlled = async label => {
      const state = await page.evaluate(async () => ({
        controlled: Boolean(navigator.serviceWorker.controller),
        scope: (await navigator.serviceWorker.ready).scope
      }));
      expect(state.controlled, label).toBe(true);
      expect(state.scope, label).toBe(new URL('./', page.url()).origin + '/miaoshu.github.io/');
    };

    await page.goto('./#book', { waitUntil: 'domcontentloaded' });
    await assertControlled('homepage book shelf');

    const shelfNovel = page.locator('#book .novel-card[data-book-id="fushengsuiyue"] .book-read');
    await expect(shelfNovel).toBeVisible();
    await shelfNovel.click();
    await expect(page).toHaveURL(/\/books\/fushengsuiyue\/trial-20261224\.html#toc$/);
    await assertControlled('normal trial reader');
    await page.locator('#toc .toc a[href="#chapter-1"]').click();
    await page.locator('.reader-dock-settings summary').click();
    await page.locator('.reader-dock-settings [data-act="focus"]').click();
    await expect(page).toHaveURL(/\/books\/fushengsuiyue\/fullscreen-trial-20261224\.html(?:\?[^#]*)?#chapter-1$/);
    await assertControlled('immersive trial reader');
    await page.locator('#chapter-1 a[href="#chapter-2"]').click();
    await expect(page).toHaveURL(/fullscreen-trial-20261224\.html(?:\?[^#]*)?#chapter-2$/);
    await assertControlled('immersive chapter navigation');
    await page.goto('./#book', { waitUntil:'domcontentloaded' });
    await page.locator('#book .novel-card[data-book-id="fushengsuiyue"] .book-archive').click();
    await expect(page).toHaveURL(/\/books\/fushengsuiyue\/index\.html\?edition=original#toc$/);
    await assertControlled('original novel reader');

    await page.locator('#chapter-1 a[href="#chapter-2"]').click();
    await expect(page).toHaveURL(/#chapter-2$/);
    await assertControlled('chapter navigation');

    await page.locator('a[href="../../index.html#book"]').last().click();
    await expect(page).toHaveURL(/\/miaoshu\.github\.io\/(?:index\.html)?#book$/);
    await expect(page.locator('#book')).toBeVisible();
    await assertControlled('return to book shelf');
  });

  test('P0 reloads a warmed novel while offline and keeps chapter navigation usable @p0', async ({ page, context }) => {
    await resetMoonlitPwa(page);
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    const novel='./books/fushengsuiyue/index.html?edition=original#chapter-1';
    await page.goto(novel, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#chapter-1')).toBeVisible();

    await expect.poll(async () => page.evaluate(async () => {
      const cache=await caches.open('moonlit-pages-v6');
      const keys=await cache.keys();
      return keys.some(req=>new URL(req.url).pathname.endsWith('/books/fushengsuiyue/index.html'));
    }), { timeout: 10000 }).toBe(true);

    await context.setOffline(true);
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await expect(page.locator('#chapter-1')).toBeVisible();
      await expect(page.locator('#chapter-1 .chapter-body')).not.toBeEmpty();
      await expect(page.evaluate(() => Boolean(navigator.serviceWorker.controller))).resolves.toBe(true);

      await page.locator('#chapter-1 a[href="#chapter-2"]').click();
      await expect(page).toHaveURL(/#chapter-2$/);
      await expect(page.locator('#chapter-2')).toBeVisible();
    } finally {
      await context.setOffline(false);
    }
  });

  test('P0 restores last-read chapter after reopening a cached novel offline @p0', async ({ page, context }) => {
    await resetMoonlitPwa(page);
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    const novel='./books/fushengsuiyue/index.html?edition=original';
    await page.goto(novel+'#chapter-2', { waitUntil: 'domcontentloaded' });
    await page.locator('#chapter-2').scrollIntoViewIfNeeded();

    await expect.poll(async () => page.evaluate(() => localStorage.getItem('miaoshu-fushengsuiyue-chapter')), { timeout: 10000 }).toBe('chapter-2');
    await expect.poll(async () => page.evaluate(async () => {
      const cache=await caches.open('moonlit-pages-v6');
      return (await cache.keys()).some(req=>new URL(req.url).pathname.endsWith('/books/fushengsuiyue/index.html'));
    }), { timeout: 10000 }).toBe(true);

    await page.close();
    await context.setOffline(true);
    const reopened=await context.newPage();
    try {
      await reopened.goto(novel, { waitUntil: 'domcontentloaded' });
      await expect(reopened.locator('#continue-reading')).toHaveClass(/is-visible/);
      await expect(reopened.locator('#continue-label')).toContainText('上次讀到');
      await expect(reopened.locator('#continue-link')).toHaveAttribute('href','#chapter-2');
      await reopened.locator('#continue-link').click();
      await expect(reopened).toHaveURL(/#chapter-2$/);
      await expect(reopened.locator('#chapter-2')).toBeVisible();
      await expect(reopened.evaluate(() => Boolean(navigator.serviceWorker.controller))).resolves.toBe(true);
    } finally {
      await context.setOffline(false);
      await reopened.close();
    }
  });

  test('P0 preserves reading, bookmark and audio progress across cache generation cleanup @p0', async ({ page }) => {
    await resetMoonlitPwa(page);
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    const novel='./books/fushengsuiyue/index.html?edition=original';
    await page.goto(novel+'#chapter-2', { waitUntil: 'domcontentloaded' });
    await page.locator('#chapter-2').scrollIntoViewIfNeeded();

    await page.evaluate(() => {
      localStorage.setItem('miaoshu-fushengsuiyue-chapter','chapter-2');
      localStorage.setItem('miaoshu-fushengsuiyue-bookmarks',JSON.stringify(['chapter-2']));
      localStorage.setItem('moonlit-audio-progress:fushengsuiyue',JSON.stringify({chapter:'chapter-2',pos:3,rate:'1.15',updatedAt:Date.now()}));
    });

    await page.evaluate(async () => {
      await caches.open('moonlit-shell-stale-reader-state');
      await caches.open('moonlit-pages-stale-reader-state');
    });

    await page.evaluate(async () => {
      const registration=await navigator.serviceWorker.getRegistration();
      await registration?.unregister();
    });
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    await expect.poll(async () => page.evaluate(async () => {
      const keys=await caches.keys();
      return keys.filter(key=>key==='moonlit-shell-stale-reader-state'||key==='moonlit-pages-stale-reader-state');
    }), { timeout: 10000 }).toEqual([]);

    const state=await page.evaluate(() => ({
      chapter:localStorage.getItem('miaoshu-fushengsuiyue-chapter'),
      bookmarks:JSON.parse(localStorage.getItem('miaoshu-fushengsuiyue-bookmarks')||'[]'),
      audio:JSON.parse(localStorage.getItem('moonlit-audio-progress:fushengsuiyue')||'null')
    }));
    expect(state.chapter).toBe('chapter-2');
    expect(state.bookmarks).toContain('chapter-2');
    expect(state.audio).toMatchObject({chapter:'chapter-2',pos:3,rate:'1.15'});

    await expect(page.locator('#continue-reading')).toHaveClass(/is-visible/);
    await expect(page.locator('#continue-link')).toHaveAttribute('href','#chapter-2');
    await expect(page.locator('#saved-chapters a[href="#chapter-2"]')).toHaveCount(1);
    await expect(page.locator('#audio-chapter')).toHaveValue('chapter-2');
    await expect(page.locator('#audio-status')).toContainText('上次聽到');
  });

  test('P0 keeps an exact-line moonlight bookmark round-trip durable across reopen and cache cleanup @p0', async ({ page, context }) => {
    await resetMoonlitPwa(page);
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    const novel='./books/fushengsuiyue/index.html?edition=original';
    await page.goto(novel+'#chapter-1', { waitUntil: 'domcontentloaded' });
    const paragraph=page.locator('#chapter-1 .chapter-body p').first();
    await expect(paragraph.locator('.moonlit-line-save')).toBeVisible();
    const pid=await paragraph.getAttribute('id');
    const quote=(await paragraph.textContent()).replace(/^☾/,'').trim().slice(0,180);

    await paragraph.locator('.moonlit-line-save').click();
    await expect(paragraph).toHaveClass(/moonlit-saved-line/);
    await expect.poll(async () => page.evaluate(() => JSON.parse(localStorage.getItem('moonlit-bookmark-details')||'[]').length)).toBeGreaterThan(0);

    await page.locator('.moonlit-bookmarks-link').click();
    await expect(page).toHaveURL(/\/bookmarks\/$/);
    await expect(page.locator('.bookmark')).toHaveCount(1);
    await expect(page.locator('.bookmark blockquote')).toContainText(quote.slice(0,40));
    const returnHref=await page.locator('.bookmark .go').getAttribute('href');
    expect(returnHref).toContain('#'+pid);
    await page.locator('.bookmark .go').click();
    await expect(page).toHaveURL(new RegExp('#'+pid+'$'));
    await expect(page.locator('#'+pid)).toHaveClass(/moonlit-saved-line/);

    await page.close();
    const reopened=await context.newPage();
    await reopened.goto('./bookmarks/', { waitUntil: 'domcontentloaded' });
    await expect(reopened.locator('.bookmark')).toHaveCount(1);
    await expect(reopened.locator('.bookmark .go')).toHaveAttribute('href',returnHref);

    await reopened.evaluate(async () => {
      await caches.open('moonlit-shell-stale-bookmark-state');
      await caches.open('moonlit-pages-stale-bookmark-state');
      const registration=await navigator.serviceWorker.getRegistration();
      await registration?.unregister();
    });
    await reopened.goto('./', { waitUntil: 'load' });
    await waitForControl(reopened);
    await expect.poll(async () => reopened.evaluate(async () => {
      const keys=await caches.keys();
      return keys.filter(key=>key==='moonlit-shell-stale-bookmark-state'||key==='moonlit-pages-stale-bookmark-state');
    }), { timeout: 10000 }).toEqual([]);

    await reopened.goto('./bookmarks/', { waitUntil: 'domcontentloaded' });
    await expect(reopened.locator('.bookmark')).toHaveCount(1);
    await expect(reopened.locator('.bookmark blockquote')).toContainText(quote.slice(0,40));
    await expect(reopened.locator('.bookmark .go')).toHaveAttribute('href',returnHref);
    await reopened.close();
  });

  test('P0 fresh activation removes stale Moonlit cache generations @p0', async ({ page }) => {
    await resetMoonlitPwa(page);

    await page.evaluate(async () => {
      await caches.open('moonlit-shell-stale-regression');
      await caches.open('moonlit-pages-stale-regression');
    });

    // A fresh registration guarantees install/activate runs instead of relying on
    // update() with byte-identical worker code, which browsers correctly skip.
    await page.reload({ waitUntil: 'load' });
    await waitForControl(page);

    await expect.poll(async () => page.evaluate(async () => {
      const keys = await caches.keys();
      return keys.filter(key => key === 'moonlit-shell-stale-regression' || key === 'moonlit-pages-stale-regression');
    }), { timeout: 10000 }).toEqual([]);
  });


  // Home Screen icon contract: keep canonical URLs stable and icon bytes synchronized.
  test('P0 keeps canonical Home Screen icon sources synchronized @p0', async ({ page }) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href','/miaoshu.github.io/apple-touch-icon.png');
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href','/miaoshu.github.io/site.webmanifest');

    const result=await page.evaluate(async () => {
      const manifest=await fetch('/miaoshu.github.io/site.webmanifest', { cache: 'reload' }).then(r => r.json());
      const sources=[
        '/miaoshu.github.io/apple-touch-icon.png',
        '/miaoshu.github.io/assets/icons/apple-touch-icon.png',
        ...manifest.icons.map(icon=>icon.src)
      ];
      const dimensions=[];
      for (const src of sources) {
        const size=await new Promise((resolve,reject)=>{
          const img=new Image();
          img.onload=()=>resolve({src,width:img.naturalWidth,height:img.naturalHeight});
          img.onerror=()=>reject(new Error('Icon failed to load: '+src));
          img.src=src;
        });
        dimensions.push(size);
      }
      const [rootBytes,mirrorBytes]=await Promise.all(
        ['/miaoshu.github.io/apple-touch-icon.png','/miaoshu.github.io/assets/icons/apple-touch-icon.png']
          .map(async src=>new Uint8Array(await fetch(src,{cache:'reload'}).then(r=>r.arrayBuffer())))
      );
      const mirrorMatches=rootBytes.length===mirrorBytes.length && rootBytes.every((value,index)=>value===mirrorBytes[index]);
      return {icons:manifest.icons,dimensions,mirrorMatches};
    });

    expect(result.icons.map(icon=>icon.src)).toEqual([
      '/miaoshu.github.io/assets/icons/moonlit-goldcat-large-192-1224.png',
      '/miaoshu.github.io/assets/icons/moonlit-goldcat-large-512-1224.png'
    ]);
    expect(result.dimensions).toEqual([
      {src:'/miaoshu.github.io/apple-touch-icon.png',width:180,height:180},
      {src:'/miaoshu.github.io/assets/icons/apple-touch-icon.png',width:180,height:180},
      {src:'/miaoshu.github.io/assets/icons/moonlit-goldcat-large-192-1224.png',width:192,height:192},
      {src:'/miaoshu.github.io/assets/icons/moonlit-goldcat-large-512-1224.png',width:512,height:512}
    ]);
    expect(result.mirrorMatches).toBe(true);
  });

});

test('installed Moonlit travel homepage revalidates online and keeps scoped offline fallback @p0',async({page,context})=>{
 await resetMoonlitPwa(page);await page.reload({waitUntil:'load'});await waitForControl(page);
 await page.evaluate(async()=>{const c=await caches.open('moonlit-pages-v6');const url=new URL('fun-guide/',location.href);await c.put(new Request(url.href,{headers:{accept:'text/html'}}),new Response('<html><body>STALE_TRAVEL_HOME</body></html>',{headers:{'Content-Type':'text/html'}}));});
 await page.goto('fun-guide/?v=motion-v4',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#heroCoastMotion')).toHaveCount(1);await expect(page.locator('#travelMotionToggle')).toHaveCount(0);await expect(page.locator('#seaGold')).toBeVisible();
 await expect(page.locator('body')).not.toContainText('STALE_TRAVEL_HOME');
 await expect.poll(()=>page.evaluate(async()=>{const c=await caches.open('moonlit-travel-homes-v1');return (await c.keys()).some(r=>new URL(r.url).pathname.endsWith('/fun-guide/'));})).toBe(true);
 await context.setOffline(true);
 await page.reload({waitUntil:'domcontentloaded'});
 await expect(page.locator('#heroCoastMotion')).toHaveCount(1);
 await expect(page.locator('body')).not.toContainText('STALE_TRAVEL_HOME');
 await context.setOffline(false);
});

test('P0 installed Moonlit homepage prefers a newer V17 page over a slow-network stale cache, retains offline fallback and reconnects @p0',async({page,context,browser,browserName})=>{
 test.skip(browserName!=='chromium','Deterministic old-service-worker migration regression uses Chromium.');
 test.setTimeout(90000);
 const {createServer}=require('node:http');
 const {readFile}=require('node:fs/promises');
 const {readFileSync}=require('node:fs');
 const {resolve,extname}=require('node:path');
 const scope='/miaoshu.github.io/',root=resolve(__dirname,'..');
 const newWorker=readFileSync(resolve(root,'sw.js'),'utf8');
 // Reconstruct the preceding exact network/cache policy from the current worker;
 // the fixture differs only by the shell version and original 180ms homepage race.
 const oldWorker=newWorker.replace("moonlit-shell-v122","moonlit-shell-v121")
   .replace("const HOME_NAVIGATION_TIMEOUT=2500;\n","")
   .replace("homepage?HOME_NAVIGATION_TIMEOUT:NAVIGATION_TIMEOUT","NAVIGATION_TIMEOUT");
 expect(oldWorker).not.toBe(newWorker);
 expect(oldWorker).not.toContain('homepage?HOME_NAVIGATION_TIMEOUT');
 const stale='<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>舊月光首頁</title></head><body>STALE_MOONLIT_HOME<script>navigator.serviceWorker.register("/miaoshu.github.io/sw.js",{scope:"/miaoshu.github.io/"})</script></body></html>';
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2'};
 let newerHtml=false,newerWorker=false,homeRequests=0,delay=0;
 const server=createServer(async(req,res)=>{
   const url=new URL(req.url,'http://127.0.0.1');
   const path=url.pathname;
   if(!path.startsWith(scope)){res.writeHead(404);return res.end();}
   res.setHeader('Cache-Control','no-store');
   if(path===scope+'sw.js'){res.setHeader('Content-Type',types['.js']);return res.end(newerWorker?newWorker:oldWorker);}
   if(path===scope||path===scope+'index.html'){
      homeRequests++;
      if(delay)await new Promise(done=>setTimeout(done,delay));
      res.setHeader('Content-Type',types['.html']);
      return res.end(newerHtml?await readFile(resolve(root,'index.html')):stale);
   }
   try {
     let relative=decodeURIComponent(path.slice(scope.length));
     if(relative.endsWith('/'))relative+='index.html';
     const file=resolve(root,relative);
     if(!file.startsWith(root+'/')){res.writeHead(403);return res.end();}
     res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');
     res.end(await readFile(file));
   }catch{res.writeHead(404);res.end();}
 });
 await new Promise((done,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',done);});
 const home='http://127.0.0.1:'+server.address().port+scope;
 const seed=async()=>page.evaluate(async stale=>{
   const c=await caches.open('moonlit-pages-v6');
   const url=new URL('/miaoshu.github.io/',location.origin);
   for(const href of [url.href,url.href+'index.html']){
     const key=new Request(href,{headers:{accept:'text/html'}});
     await c.put(key,new Response(stale,{headers:{'content-type':'text/html'}}));
   }
 },stale);
 const assertMotion=async p=>{
   await expect(p.locator('#moonMotion')).toHaveCount(1);
   await expect(p.locator('body')).not.toContainText('STALE_MOONLIT_HOME');
   await expect.poll(()=>p.locator('#moonMotion').getAttribute('data-frames'),{timeout:15000}).not.toBeNull();
   const first=Number(await p.locator('#moonMotion').getAttribute('data-frames'));
   await expect.poll(async()=>Number(await p.locator('#moonMotion').getAttribute('data-frames')),{timeout:10000}).toBeGreaterThan(first);
   await expect(p.locator('#moonLive')).toHaveCount(0);
   await expect(p.locator('.moonlit-site-network a')).toHaveCount(2);
 };
 let newcomer;
 try {
   await page.setViewportSize({width:390,height:932});
   await page.goto(home,{waitUntil:'domcontentloaded'});
   expect((await waitForControl(page)).controlled).toBe(true);
   await page.reload({waitUntil:'domcontentloaded'});
   await expect(page.locator('body')).toContainText('STALE_MOONLIT_HOME');
   await seed();
   // Real network delay occurs in the local HTTP server, not in mocked fetch or a timer-only worker simulation.
   newerHtml=true;delay=450;
   await page.goto(home+'?v=old-worker-repro',{waitUntil:'domcontentloaded'});
   await expect(page.locator('body')).toContainText('STALE_MOONLIT_HOME');
   // New worker is now available; verify a genuine browser update and activation.
   newerWorker=true;
   await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();const changed=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('wait for new worker controller timed out')),15000);navigator.serviceWorker.addEventListener('controllerchange',()=>{clearTimeout(timeout);resolve();},{once:true});});await Promise.all([reg.update(),changed]);});
   await expect.poll(()=>page.evaluate(async()=>{const keys=await caches.keys();return keys.includes('moonlit-shell-v122')&&!keys.includes('moonlit-shell-v121');}),{timeout:15000}).toBe(true);
   await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),{timeout:15000}).toBe(true);
   // Seed a stale warmed document even after activation, representing the exact future-update case.
   // Both old launch URL forms must receive fresh HTML on their first navigation, including a 450ms network.
   await seed();
   await page.goto(home,{waitUntil:'domcontentloaded'});
   await assertMotion(page);
   await seed();
   await page.goto(home+'index.html?v=slow-fresh-launch',{waitUntil:'domcontentloaded'});
   await assertMotion(page);
   // Confirm canonical root is warmed with the current document before offline navigation.
   await page.goto(home+'?v=warm-current',{waitUntil:'domcontentloaded'});
   await assertMotion(page);
   await expect.poll(()=>page.evaluate(async()=>{const c=await caches.open('moonlit-pages-v6');const r=await c.match(new Request(new URL('/miaoshu.github.io/',location.origin),{headers:{accept:'text/html'}}));return !!r&&(await r.text()).includes('id="moonMotion"');}),{timeout:10000}).toBe(true);
   const beforeOffline=homeRequests;
   await context.setOffline(true);
   try {
     await page.goto(home,{waitUntil:'domcontentloaded'});
     await expect(page.locator('#moonMotion')).toHaveCount(1);
     await expect(page.locator('body')).not.toContainText('STALE_MOONLIT_HOME');
     expect(homeRequests).toBe(beforeOffline);
   }finally{await context.setOffline(false);}
   await seed();
   await page.goto(home+'?v=reconnected',{waitUntil:'domcontentloaded'});
   await assertMotion(page);
   expect(homeRequests).toBeGreaterThan(beforeOffline);
   // An entirely new visitor remains fresh without relying on installed caches.
   newcomer=await browser.newContext({viewport:{width:390,height:932}});
   const fresh=await newcomer.newPage();
   await fresh.goto(home,{waitUntil:'domcontentloaded'});
   await assertMotion(fresh);
 }finally{
   await context.setOffline(false);
   await newcomer?.close();
   await page.close();
   await new Promise(done=>{server.close(done);server.closeAllConnections?.();});
 }
});
