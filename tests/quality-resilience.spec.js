const {test,expect}=require('@playwright/test');
test.beforeEach(async({page,baseURL})=>{await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(baseURL).origin?route.continue():route.abort())});
test('speech errors retry the same passage and preserve position',async({page})=>{
 await page.addInitScript(()=>{
  window.__spoken=[];window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};
  Object.defineProperty(window,'speechSynthesis',{value:{paused:false,speaking:false,pending:false,cancel(){},resume(){},pause(){},speak(u){window.__spoken.push(u.text);setTimeout(()=>u.onerror?.({error:'synthesis-failed'}),10)}}});
 });
 await page.goto('books/liangzhongtiankong/');await page.locator('#audio-play').click();
 await expect(page.locator('#audio-status')).toContainText('已保留位置');
 const spoken=await page.evaluate(()=>window.__spoken);expect(spoken).toHaveLength(3);expect(new Set(spoken).size).toBe(1);
 await page.locator('#audio-play').click();await expect.poll(()=>page.evaluate(()=>window.__spoken.length)).toBeGreaterThan(3);
 expect(await page.evaluate(()=>window.__spoken[3])).toBe(spoken[0]);
});
test('homepage external photo failure preserves gallery entry without intrusive error copy',async({page})=>{
 await page.route('**/lh3.googleusercontent.com/**',route=>route.abort());
 await page.goto('./');
 const photo=page.locator('.album-photo').first();
 await photo.scrollIntoViewIfNeeded();
 await expect(photo.getByRole('link',{name:/攝影館/})).toHaveAttribute('href',/gallery\/index\.html#/);
 await expect(photo.locator('.external-photo-error')).toHaveCount(0);
 await expect(photo).not.toContainText('照片暫時無法載入');
});
for(const width of [320,375,390,430])test('reader keeps its layout at '+width,async({page})=>{
 await page.setViewportSize({width,height:844});await page.goto('books/liangzhongtiankong/');
 await expect(page.locator('#audio-play')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('visited reader remains usable offline after worker control',async({page,context})=>{
 await page.goto('./');await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();
 await page.goto('books/liangzhongtiankong/');
 await expect.poll(()=>page.evaluate(async()=>{const cache=await caches.open('moonlit-runtime-v1');return (await cache.keys()).some(req=>new URL(req.url).pathname.endsWith('/books/reader.js'))})).toBe(true);
 await context.setOffline(true);await page.reload();
 await expect(page.locator('#audio-play')).toBeVisible();await expect(page.locator('.chapter').first()).toBeVisible();
 expect(await page.evaluate(()=>getComputedStyle(document.querySelector('.chapter')).fontSize)).not.toBe('');
 await context.setOffline(false);
});

test('homepage offers responsive external thumbnails with bounded public display source',async({page})=>{
 await page.setViewportSize({width:375,height:844});await page.goto('./');
 const photo=page.locator('.album-photo img').first();await page.locator('.album-photo').first().scrollIntoViewIfNeeded();
 await expect(photo).toHaveAttribute('srcset',/=w640-rw 640w, .*s2000-rw 1086w/);
 await expect(photo).toHaveAttribute('data-full-src',/=s2000-rw$/);
 await expect.poll(()=>photo.evaluate(img=>img.currentSrc)).toContain('=w640-rw');
});

for(const error of ['interrupted','canceled'])test('speech '+error+' keeps position and restores the play button',async({page})=>{
 await page.addInitScript(error=>{window.__spoken=[];window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};Object.defineProperty(window,'speechSynthesis',{value:{paused:false,speaking:false,pending:false,cancel(){},resume(){},pause(){},speak(u){window.__spoken.push(u.text);if(window.__spoken.length===1)setTimeout(()=>u.onerror?.({error}),10)}}})},error);
 await page.goto('books/liangzhongtiankong/');await page.locator('#audio-play').click();
 await expect(page.locator('#audio-status')).toContainText('語音已中斷');await expect(page.locator('#audio-play')).toContainText('開始朗讀');
 await page.locator('#audio-play').click();await expect.poll(()=>page.evaluate(()=>window.__spoken.length)).toBe(2);
 expect(await page.evaluate(()=>window.__spoken[0]===window.__spoken[1])).toBe(true);
});
test('invalid saved audio position and rate restore safe defaults',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('moonlit-audio-progress:liangzhongtiankong',JSON.stringify({chapter:'chapter-1',pos:-99,rate:'99'})));
 await page.goto('books/liangzhongtiankong/');await expect(page.locator('#audio-rate')).toHaveValue('1');
 await expect(page.locator('#audio-status')).toContainText('第 1 段');await expect(page.locator('#audio-resume')).toBeVisible();
});
test('pagehide restores idle audio controls and preserves position',async({page})=>{
 await page.addInitScript(()=>{window.__spoken=[];window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}};Object.defineProperty(window,'speechSynthesis',{value:{paused:false,speaking:false,pending:false,cancel(){},resume(){},pause(){},speak(u){window.__spoken.push(u.text)}}})});
 await page.goto('books/liangzhongtiankong/');await page.locator('#audio-play').click();await expect.poll(()=>page.evaluate(()=>window.__spoken.length)).toBe(1);
 await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(page.locator('#audio-play')).toContainText('開始朗讀');await expect(page.locator('#audio-status')).toContainText('已保留朗讀位置');
 await page.locator('#audio-play').click();await expect.poll(()=>page.evaluate(()=>window.__spoken.length)).toBe(2);expect(await page.evaluate(()=>window.__spoken[0]===window.__spoken[1])).toBe(true);
});

for(const viewport of [{width:1280,height:800},{width:390,height:844},{width:320,height:700}]){
 test('travel map fullscreen retains actual data and operable overlays at '+viewport.width,async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize(viewport);
  await page.goto('fun-guide/map/');
  // Actual checked-in directory manifest and shards; test.beforeEach blocks external OSM tiles.
  const m=await (await page.request.get('fun-guide/directory/manifest.json')).json();
  const count=m.total.toLocaleString('zh-TW');
  await expect(page.locator('#count')).toContainText('共 '+count+' 個已定位地點',{timeout:30000});
  const place=page.locator('#places button').first();
  await expect(place).toBeVisible();
  const name=await place.evaluate(el=>el.firstChild.textContent.trim().replace(/^[^ ]+ /,''));
  expect(name.length).toBeGreaterThan(0);
  const togg=page.locator('#fullscreenMap'),filters=page.locator('#mapFilterToggle'),places=page.locator('#mapPlacesToggle');
  await togg.click();
  await expect(togg).toHaveText('退出全螢幕');
  await expect(togg).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('header')).not.toBeVisible();
  await expect(page.locator('.toolbar')).not.toBeVisible();
  await expect(page.locator('.sidebar')).not.toBeVisible();
  const mapRect=await page.locator('#map').boundingBox();
  expect(mapRect.width).toBeGreaterThanOrEqual(viewport.width-2);
  expect(mapRect.height).toBeGreaterThanOrEqual(viewport.height-2);
  await expect(page.getByRole('link',{name:'OpenStreetMap 貢獻者'})).toBeVisible();
  await filters.click();
  await expect(page.locator('.toolbar')).toBeVisible();
  await page.locator('#query').fill(name);
  await expect(page.locator('#count')).not.toContainText(count+' 個符合地點');
  await page.keyboard.press('Escape');
  await expect(page.locator('.toolbar')).not.toBeVisible();
  await expect(page.locator('#query')).toHaveValue(name);
  await places.click();
  await expect(page.locator('.sidebar')).toBeVisible();
  await expect(place).toBeVisible();
  await place.click();
  await expect(page.locator('#detail h2')).toHaveText(name);
  await expect(page.locator('#detail')).not.toContainText('讀取地址與介紹…',{timeout:15000});
  await expect(page.locator('#detail')).not.toContainText('詳細資料暫時無法讀取');
  await expect(page.getByRole('link',{name:'Google 導航、評價'})).toHaveAttribute('href',/query=/);
  await expect(page.getByRole('link',{name:'Google 導航、評價'})).toHaveCount(1);
  await expect(page.getByRole('link',{name:'Apple 導航'})).toHaveAttribute('href',/maps\.apple\.com\/directions\?destination=/);
  await places.click();
  await expect(page.locator('.sidebar')).not.toBeVisible();
  const selectedPin=page.locator('#pins button[aria-pressed="true"]');
  await expect(selectedPin).toBeVisible();
  await selectedPin.click();
  await expect(page.locator('.sidebar')).toBeVisible();
  await expect(page.locator('#detail h2')).toHaveText(name);
  await expect(page.getByRole('link',{name:'OpenStreetMap 貢獻者'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('.sidebar')).not.toBeVisible();
  await page.keyboard.press('Escape');
  await expect(togg).toHaveText('全螢幕地圖');
  await expect(page.locator('header')).toBeVisible();
  await expect(page.locator('#query')).toHaveValue(name);
  await expect(page.locator('#detail h2')).toHaveText(name);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}


test('travel home and directory use one Google business link and Apple navigation',async({page})=>{
  await page.goto('fun-guide/');
  const latest=page.locator('#pocketDirectory .pd-card').first();
  await expect(latest).toBeVisible({timeout:20000});
  await expect(latest.getByRole('link',{name:'Google 導航、評價',exact:true})).toHaveCount(1);
  await expect(latest.getByRole('link',{name:'Apple 導航',exact:true})).toBeVisible();
  await expect(latest.getByRole('link',{name:'Google 精準定位'})).toHaveCount(0);
  await page.goto('fun-guide/directory/?q='+encodeURIComponent('東港益仔海產店')+'&category=food&city=pingtung');
  const row=page.locator('.pd-card').filter({hasText:'東港益仔海產店'}).first();
  await expect(row).toBeVisible({timeout:20000});
  const google=row.getByRole('link',{name:'Google 導航、評價',exact:true}),apple=row.getByRole('link',{name:'Apple 導航',exact:true});
  await expect(google).toHaveCount(1);
  const target=new URL(await google.getAttribute('href'));
  expect(target.searchParams.get('query_place_id')).toBe('ChIJ7-P6PZrhcTQRi1t1jeYwN1g');
  expect(target.searchParams.get('query')).toContain('屏東縣東港鎮光復路三段78-3號');
  expect(new URL(await apple.getAttribute('href')).searchParams.get('destination')).toBe('屏東縣東港鎮光復路三段78-3號');
  await expect(row.getByRole('link',{name:'Google 精準定位'})).toHaveCount(0);
  await expect(apple).toBeVisible();
});
