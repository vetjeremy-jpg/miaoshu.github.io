const {test,expect}=require('@playwright/test');const fs=require('node:fs');
test('journal article links keep native Enter navigation',async({page})=>{
 await page.goto('posts/',{waitUntil:'domcontentloaded'});await expect(page).toHaveURL(/posts\/$/);
 const link=page.locator('#journey-timeline a:not(.journey-map-link)').first(),href=await link.getAttribute('href');await link.press('Enter');await expect(page).toHaveURL(new RegExp(href.replace(/\/$/,'')+'/?$'));
});
test('journal filters announce state, clear empty details, and survive resize and reload',async({page})=>{
 const source=fs.readFileSync('posts/journeys.js','utf8')+'\nwindow.MIAOSHU_JOURNEYS.push({...window.MIAOSHU_JOURNEYS[0],id:"older-fixture",date:"2025-01-01",region:"桃園"});';await page.route('**/journeys.js*',route=>route.fulfill({contentType:'text/javascript',body:source}));
 await page.goto('posts/',{waitUntil:'domcontentloaded'});await page.locator('[data-year="2025"]').click();await expect(page.locator('[data-year="2025"]')).toHaveAttribute('aria-pressed','true');await page.locator('[data-region="臺北"]').click();await expect(page.locator('#journey-detail')).toContainText('沒有符合');await expect(page.locator('#journey-timeline a:not(.journey-map-link)')).toHaveCount(0);await expect(page.locator('#journey-nodes button')).toHaveCount(0);
 await page.locator('[data-year="全部"]').click();await expect(page.locator('#journey-timeline a:not(.journey-map-link)')).toHaveCount(1);const url=page.url();await page.setViewportSize({width:390,height:844});await expect(page).toHaveURL(url);await page.reload();await expect(page.locator('[data-region="臺北"]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#journey-detail')).toContainText('把臺北走成一封給自己的信');
});
test('phone constellation offers nearby links, restorable filters and an always reachable home exit',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('works/',{waitUntil:'domcontentloaded'});await page.locator('[data-filter="human"]').click();await expect(page.locator('#theme-results')).toBeVisible();await expect(page.locator('#theme-results')).toContainText('雨停以後');
 await expect(page).toHaveURL(/theme=human/);await page.reload();await expect(page.locator('[data-filter="human"]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#theme-results a').first()).toHaveAttribute('href','../books/rain-stops-i-remain/');
 await page.locator('[data-filter="all"]').click();await expect(page.locator('#theme-results')).toBeHidden();await expect(page).not.toHaveURL(/theme=/);await page.locator('.work-node').last().scrollIntoViewIfNeeded();const exit=page.getByRole('navigation',{name:'離開作品星圖'}).getByRole('link',{name:'← 回網站首頁',exact:true});await expect(exit).toBeInViewport();await exit.click();await expect(page.locator('h1')).toContainText('故事');
});
test('journal map opens in place and returns focus to the matching timeline entry', async({page,baseURL})=>{
 await page.setViewportSize({width:390,height:844});
 await page.route('https://**/*',r=>new URL(r.request().url()).origin===new URL(baseURL).origin?r.continue():r.abort());
 await page.goto('posts/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>window.__journalSameDocument=true);
 const card=page.locator('#taipei-grand-trail-20260928 .journal-actions a[href*="?journey"]');
 await card.click();
 await expect(page).toHaveURL(/journey=taipei-grand-trail-20260928#journey-map-title$/);
 await expect(page.locator('#journey-map-title')).toBeFocused();
 await expect(page.locator('#journey-detail')).toContainText('把臺北走成一封給自己的信');
 expect(await page.evaluate(()=>window.__journalSameDocument)).toBe(true);
 await page.getByRole('button',{name:'在時間軸查看'}).click();
 await expect(page.locator('#timeline-taipei-grand-trail-20260928')).toBeFocused();
 await page.locator('#timeline-taipei-grand-trail-20260928 a:not(.journey-map-link)').click();
 const top=page.getByRole('link',{name:'回文章開頭',exact:false});
 await expect(top).toBeVisible();
 expect((await top.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await top.click();
 await expect(page).toHaveURL(/#note-start$/);
 await expect(page.locator('#note-start')).toBeFocused();
 await page.getByRole('link',{name:'回札記列表',exact:false}).click();
 await expect(page).toHaveURL(/posts\/#journal-title$/);
});

test('travel directory and full map resolve same-county secondary detail shard',async({page})=>{
  await page.route('https://**/*',route=>route.abort());
  const fields=['id','name','category','countyCode','district','lat','lon','shard_offset','curated','added_at','shard_path','sourceKey','address'];
  const a=['fixture-a','分片甲店','food','taipei','中正區',25.03,121.52,0,false,'2026-12-24','groups/food/taipei-1.json','restaurant','臺北市中正區甲路1號'];
  const b=['fixture-b','分片乙店','food','taipei','中正區',25.04,121.53,0,false,'2026-12-24','groups/food/taipei-2.json','overture','臺北市中正區乙路2號'];
  const ma={total:2,county_order:['臺北市'],county_codes:{'臺北市':'taipei'},groups:[{path:a[10],category:'food',countyCode:'taipei',count:1},{path:b[10],category:'food',countyCode:'taipei',count:1}],map_index:{fields,parts:[{path:'map-index-01.json',count:1},{path:'map-index-02.json',count:1}]}};
  const records={'manifest.json':ma,'map-index-01.json':[a],'map-index-02.json':[b],[a[10]]:[{id:a[0],address:'臺北市中正區甲路1號',detail:'甲店介紹'}],[b[10]]:[{id:b[0],address:'臺北市中正區乙路2號',detail:'乙店的不同分片介紹',detailStatus:'地圖開放資料',sourceKey:'overture',sourceDate:'2026-12-16',operating_status:'open',sourceLicenses:['CDLA-Permissive-2.0']}]};
  await page.route('**/fun-guide/directory/**/*.json*',route=>{const path=new URL(route.request().url()).pathname.split('/fun-guide/directory/')[1];return Object.hasOwn(records,path)?route.fulfill({json:records[path]}):route.continue()});
  await page.goto('fun-guide/directory/');
  const card=page.locator('.pd-card').filter({hasText:'分片乙店'});
  await expect(page.locator('#pdStatus')).toContainText('全部 2 筆');
  await expect(card).toContainText('開放地圖資料');
  expect(new URL(await card.getByRole('link',{name:'Google 導航、評價'}).getAttribute('href')).searchParams.get('query')).toContain('臺北市中正區乙路2號');
  await card.getByText('查看詳細介紹').click();
  await expect(card).toContainText('乙店的不同分片介紹');
  await expect(card).toContainText('來源地址：臺北市中正區乙路2號');
  await expect(card).toContainText('來源營業狀態：營業中');
  await expect(card.getByRole('link',{name:'Overture Maps Foundation'})).toBeVisible();
  await expect(card.getByRole('link',{name:'CDLA-Permissive-2.0 授權全文'})).toHaveAttribute('href',/directory\/CDLA-Permissive-2\.0\.txt$/);
  const google=card.getByRole('link',{name:'Google 導航、評價'});
  expect(new URL(await google.getAttribute('href')).searchParams.get('query')).toContain('臺北市中正區乙路2號');
  await card.getByRole('link',{name:'地圖上看'}).click();
  await expect(page.locator('#detail h2')).toHaveText('分片乙店');
  await expect(page.locator('#detail')).toContainText('乙店的不同分片介紹');
  await expect(page.locator('#detail')).not.toContainText('甲店介紹');
  await expect(page.locator('#detail')).toContainText('開放地圖資料');
  await expect(page.locator('#detail')).not.toContainText('來源版本：2026-12-16');
  await expect(page.locator('#detail')).not.toContainText('加入 2026-12-24');
  await expect(page.locator('#detail')).toContainText('來源營業狀態：營業中');
  await expect(page.locator('#detail').getByRole('link',{name:'CDLA-Permissive-2.0 授權全文'})).toBeVisible();
});

test('travel index supports 60001 locations with bounded card and marker DOM',async({page})=>{
  test.setTimeout(90000);
  await page.route('https://**/*',route=>route.abort());
  const fields=['id','name','category','countyCode','district','lat','lon','shard_offset','curated','added_at','shard_path'];
  const total=60001,rows=Array.from({length:total},(_,i)=>['scale-'+i,'測試地點'+i,'food','taipei','中正區',25+(i%100)/1000,121.5+Math.floor(i/100)/1000,i%5000,false,'2026-12-24','groups/food/taipei-'+Math.floor(i/5000)+'.json']);
  const parts=[];const groups=[];const files={};
  for(let j=0;j<Math.ceil(total/5000);j++){const path='map-index-'+j+'.json',group='groups/food/taipei-'+j+'.json',a=rows.slice(j*5000,(j+1)*5000);parts.push({path,count:a.length});groups.push({path:group,category:'food',countyCode:'taipei',count:a.length});files[path]=a;}
  files['manifest.json']={total,county_order:['臺北市'],county_codes:{'臺北市':'taipei'},groups,map_index:{fields,parts}};
  await page.setViewportSize({width:390,height:844});
  await page.route('**/fun-guide/directory/**/*.json*',route=>{const path=new URL(route.request().url()).pathname.split('/fun-guide/directory/')[1];return Object.hasOwn(files,path)?route.fulfill({json:files[path]}):route.continue()});
  await page.goto('fun-guide/directory/');
  await expect(page.locator('#pdStatus')).toContainText('全部 60,001 筆',{timeout:30000});
  await expect(page.locator('.pd-card')).toHaveCount(24);
  await page.goto('fun-guide/map/');
  await expect(page.locator('#count')).toContainText('共 60,001 個已定位地點',{timeout:30000});
  await expect(page.locator('#places button')).toHaveCount(24);
  expect(await page.locator('#pins button').count()).toBeLessThan(500);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

test('warm travel tabs revalidate manifest and pin every index/detail request to release',async({page})=>{
  await page.route('https://**/*',route=>route.abort());
  await page.addInitScript(()=>{const native=window.fetch.bind(window);window.__travelCache=[];window.fetch=(input,init)=>{let url=new URL(typeof input==='string'?input:(input instanceof URL?input.href:input.url),location.href);if(url.pathname.includes('/directory/')&&url.pathname.endsWith('.json'))window.__travelCache.push({path:url.pathname.split('/directory/')[1],version:url.searchParams.get('v'),cache:init?.cache});return native(input,init)}});
  const fields=['id','name','category','countyCode','district','lat','lon','shard_offset','curated','added_at','shard_path'];
  const group='groups/food/taipei.json',part='map-index-01.json',release='data-cache-v1-20261224';
  let current='warm-a';
  const versions={
    'warm-a':[['warm-old','舊資料店','food','taipei','中正區',25.03,121.52,0,false,'2026-12-24',group]],
    'warm-b':[['warm-new','新資料店','food','taipei','中正區',25.04,121.53,0,false,'2026-12-24',group],['warm-more','另一新店','food','taipei','中正區',25.05,121.54,1,false,'2026-12-24',group]]
  };
  await page.route('**/fun-guide/directory/**/*.json*',route=>{
    const url=new URL(route.request().url()),path=url.pathname.split('/fun-guide/directory/')[1],version=url.searchParams.get('v');
    if(path==='manifest.json'){const v=version===release?current:'warm-a',rows=versions[v];return route.fulfill({json:{version:v,total:rows.length,county_order:['臺北市'],county_codes:{'臺北市':'taipei'},groups:[{path:group,category:'food',countyCode:'taipei',count:rows.length}],map_index:{fields,parts:[{path:part,count:rows.length}]}}})}
    const dataset=versions[version]||versions['warm-a'];
    if(path===part)return route.fulfill({json:dataset});
    if(path===group)return route.fulfill({json:dataset.map(row=>({id:row[0],address:'臺北市中正區測試路',detail:row[1]+'詳細介紹'}))});
    return route.continue();
  });
  await page.goto('fun-guide/directory/');
  await expect(page.locator('#pdStatus')).toContainText('全部 1 筆');
  await page.locator('.pd-card').filter({hasText:'舊資料店'}).getByText('查看詳細介紹').click();
  await expect(page.locator('.pd-card')).toContainText('舊資料店詳細介紹');
  await page.evaluate(()=>window.__travelCache).then(requests=>{
    expect(requests).toContainEqual({path:'manifest.json',version:release,cache:'no-cache'});
    expect(requests).toContainEqual({path:part,version:'warm-a',cache:'no-cache'});
    expect(requests).toContainEqual({path:group,version:'warm-a',cache:'no-cache'});
  });
  current='warm-b';await page.reload();
  await expect(page.locator('#pdStatus')).toContainText('全部 2 筆');
  await expect(page.locator('.pd-card').filter({hasText:'舊資料店'})).toHaveCount(0);
  const next=page.locator('.pd-card').filter({hasText:'新資料店'});await expect(next).toBeVisible();
  await next.getByText('查看詳細介紹').click();await expect(next).toContainText('新資料店詳細介紹');
  await page.evaluate(()=>window.__travelCache).then(requests=>{
    expect(requests).toContainEqual({path:'manifest.json',version:release,cache:'no-cache'});
    expect(requests).toContainEqual({path:part,version:'warm-b',cache:'no-cache'});
    expect(requests).toContainEqual({path:group,version:'warm-b',cache:'no-cache'});
  });
});


test('travel cover displays the exact approved V35 still image without its retired overlay and caption below',async({page})=>{
 const {createHash}=require('node:crypto');
 const sha=name=>createHash('sha256').update(fs.readFileSync('fun-guide/'+name)).digest('hex');
 expect(sha('hero-v3-photo13.webp')).toBe('5ce50d88daf604d22caca07f74af22f1592277b7757c1b2639f3e3c963172592');
 expect(sha('hero-wave-overlay-natural.webp')).toBe('e411e402c392eda48346da2b340fc42ace43e4bcb6e5fa5f967abb7ef6d48635');
 expect(sha('hero-v35-approved.webp')).toBe('35eb83036ad13f4c827a5875f52e010779bb9b87d69d7c667b650830a98aea89');
 await page.setViewportSize({width:1363,height:936});
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 const base=page.locator('#heroPhoto');await expect(base).toHaveAttribute('src',/^hero-v35-approved\.webp/);
 await expect(page.locator('#heroWaveOverlay')).toHaveCount(0);
 await expect(page.locator('.hero-photo-caption')).toContainText('TAIWAN IN FOCUS');
 await expect(page.locator('.cover-photo figcaption')).toHaveCount(0);
 await expect.poll(()=>base.evaluate(e=>[e.naturalWidth,e.naturalHeight])).toEqual([1672,941]);
 for(const width of [1363,1024,768,390,320]){
   await page.setViewportSize({width,height:936});
   const layout=await base.evaluate(e=>{const box=e.getBoundingClientRect(),style=getComputedStyle(e);return {x:box.x,y:box.y,w:box.width,h:box.height,fit:style.objectFit,pos:style.objectPosition,natural:[e.naturalWidth,e.naturalHeight]}});
   expect(layout.natural).toEqual([1672,941]);expect(layout.w).toBeGreaterThan(0);expect(layout.h).toBeGreaterThan(0);
   const caption=await page.locator('.hero-photo-caption').boundingBox();
   expect(caption).not.toBeNull();expect(caption.y).toBeGreaterThan(layout.y+layout.h);
   expect(Math.abs((caption.x+caption.width/2)-(layout.x+layout.w/2))).toBeLessThan(2);
 }
});

test('approximate official address coordinates remain distinct from precise pins and navigate by address',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',route=>route.abort());
  const fields=['id','name','category','countyCode','district','lat','lon','shard_offset','curated','added_at','shard_path','sourceKey','address','coordinateQuality'];
  const a=['reference-fixture','參考門牌測試店','food','taipei','中正區',25.03,121.52,0,false,'2026-12-24','groups/food/taipei-reference.json','taxdoor','臺北市中正區甲路1號','reference'];
  const b=['normal-fixture','一般測試店','food','taipei','中正區',25.08,121.56,0,false,'2026-12-24','groups/food/taipei-normal.json','restaurant','臺北市中正區乙路2號'];
  const ma={total:2,reference_coordinate_count:1,county_order:['臺北市'],county_codes:{'臺北市':'taipei'},groups:[{path:a[10],category:'food',countyCode:'taipei',count:1},{path:b[10],category:'food',countyCode:'taipei',count:1}],map_index:{fields,parts:[{path:'map-index-01.json',count:1},{path:'map-index-02.json',count:1}]}};
  const records={'manifest.json':ma,'map-index-01.json':[a],'map-index-02.json':[b],[a[10]]:[{id:a[0],address:a[12],detail:'官方人工門牌點位僅供參考',coordinateQuality:'reference',sourceKey:'taxdoor'}],[b[10]]:[{id:b[0],address:b[12],detail:'一般介紹'}]};
  await page.route('**/fun-guide/directory/**/*.json*',route=>{const path=new URL(route.request().url()).pathname.split('/fun-guide/directory/')[1];return Object.hasOwn(records,path)?route.fulfill({json:records[path]}):route.continue()});
  await page.goto('fun-guide/directory/');
  const card=page.locator('.pd-card').filter({hasText:'參考門牌測試店'}),normal=page.locator('.pd-card').filter({hasText:'一般測試店'});
  await expect(page.locator('#pdStatus')).toContainText('含 1 個門牌參考位置');
  await expect(card).toContainText('門牌參考位置（非精準店門）');
  await expect(normal).not.toContainText('門牌參考位置');
  expect(new URL(await card.getByRole('link',{name:'Google 導航、評價'}).getAttribute('href')).searchParams.get('query')).toContain(a[12]);
  expect(new URL(await card.getByRole('link',{name:'Apple 導航'}).getAttribute('href')).searchParams.get('destination')).toBe(a[12]);
  await card.getByRole('link',{name:'地圖上看'}).click();
  await expect(page.locator('#detail h2')).toHaveText(a[1]);
  await expect(page.locator('#detail')).toContainText('門牌參考位置（非精準店門）');
  await expect(page.locator('#referenceLegend')).toBeVisible();
  await expect(page.locator('#pins button.reference-pin').first()).toHaveText('約');
  await page.setViewportSize({width:1280,height:800});
  await expect(page.locator('#referenceLegend')).toBeVisible();
  expect(new URL(await page.locator('#detail').getByRole('link',{name:'Apple 導航'}).getAttribute('href')).searchParams.get('destination')).toBe(a[12]);
});

test('travel home text-only pocket categories, single news photo and motion preserve mobile navigation and hidden weekly empty state',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/fun-guide/weekly/current.json*',r=>r.fulfill({json:{status:'draft',items:[]}}));
  await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
  const groups=page.locator('#pocketDirectory .pocket-groups .pocket-group');
  await expect(groups).toHaveCount(3);
  await expect(page.locator('#pocketDirectory img')).toHaveCount(0);
  const cats=['food','sight','stay'], labels=['美食','景點','住宿'];
  for(let i=0;i<3;i++){
    const group=groups.nth(i), more=group.locator('.pocket-group-head .pd-more');
    await group.scrollIntoViewIfNeeded();
    await expect(group.locator('h3')).toHaveText('最新'+labels[i]);
    await expect(more).toHaveAttribute('href','directory/?category='+cats[i]);
    await expect(group.locator('.pocket-grid > *')).toHaveCount(3);
    await expect(group.locator('.pocket-grid details summary').first()).toContainText('查看詳細介紹');
    const box=await group.boundingBox(); expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(391);
  }
  await expect(page.locator('.hero h1')).toHaveCSS('color','rgb(19, 70, 95)');
  await expect(page.locator('.hero h1 em')).toHaveCSS('color','rgb(19, 70, 95)');
  await expect(page.locator('#heroPhoto')).toHaveAttribute('src',/hero-v35-approved\.webp/);
  await expect(page.locator('#directoryMapCount')).toContainText('個已定位地點');
  const mobileOverflow=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,button:document.querySelector('#explore .plain-link.pd-more').getBoundingClientRect().right,count:document.getElementById('directoryMapCount').getBoundingClientRect().right}));
  expect(mobileOverflow.documentWidth).toBeLessThanOrEqual(mobileOverflow.width);expect(mobileOverflow.button).toBeLessThanOrEqual(mobileOverflow.width);expect(mobileOverflow.count).toBeLessThanOrEqual(mobileOverflow.width);
  const news=page.locator('#news .latest-editorial-banner');
  await expect(page.locator('#news img')).toHaveCount(1);
  await news.scrollIntoViewIfNeeded();await expect(news.locator('img')).toHaveJSProperty('complete',true);
  expect(await news.locator('img').evaluate(im=>im.naturalWidth>0)).toBe(true);
  await expect(page.locator('#weekly-picks')).toBeHidden();
  await expect(page.locator('#weekly-picks .weekly-card')).toHaveCount(0);
  await expect(page.locator('#planForm')).toBeVisible();
  const taste=page.locator('.inspiration-card.taste'),town=page.locator('.inspiration-card.culture');
  await taste.scrollIntoViewIfNeeded();
  await expect(taste.locator('img')).toHaveAttribute('src',/local-food-photo12\.webp/);
  await expect(town.locator('img')).toHaveAttribute('src',/town-photo13\.webp/);
  for(const card of [taste,town]){
    const sizes=await card.evaluate(n=>{const i=n.querySelector('img').getBoundingClientRect(),s=n.querySelector('.v16-card-motion').getBoundingClientRect();return [i.width,i.height,s.width,s.height]});
    expect(Math.abs(sizes[0]-sizes[2])).toBeLessThan(2);expect(Math.abs(sizes[1]-sizes[3])).toBeLessThan(2);
    expect(await card.locator('.v16-card-motion').evaluate(n=>getComputedStyle(n).pointerEvents)).toBe('none');
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(taste.locator('.v16-card-motion')).toBeVisible();await expect(town.locator('.v16-card-motion')).toBeVisible();
  await page.setViewportSize({width:1280,height:900});await page.emulateMedia({reducedMotion:'no-preference'});
  await expect(taste.locator('.v16-card-motion')).toBeVisible();await expect(town.locator('.v16-card-motion')).toBeVisible();
  await expect(page.locator('#news .news-tabs')).toBeVisible();
  const desktop=await groups.first().boundingBox();expect(desktop.width).toBeGreaterThan(400);
  const count=JSON.parse(fs.readFileSync('fun-guide/directory/manifest.json','utf8')).total;await expect(page.locator('#pocketDirectory .pd-status')).toContainText(count.toLocaleString('zh-TW'));
});

test('weekly recommendations publish nine unique text entries in three expanded groups without a required image',async({page})=>{
  const keys=['sight','food','stay'];
  const valid={status:'published',week:'2026-12-25',theme:'測試主題',intro:'測試用引言',categories:Object.fromEntries(keys.map(k=>[k,{intro:'測試分類導言'}])),items:keys.flatMap(k=>[0,1,2].map(i=>({id:'fixture-'+k+i,title:'測試推薦'+k+i,category:k,region:'臺灣',summary:'測試用的完整資料',detail:'weekly/fixture-'+k+i+'.html',checkedAt:'2026-12-25',sourceUrl:'https://example.com/official'})))};
  await page.route('https://**/*',r=>r.abort());
  await page.route('**/fun-guide/weekly/current.json*',r=>r.fulfill({json:valid}));
  await page.route('**/fun-guide/weekly/fixture-*.html',r=>r.fulfill({body:'<!doctype html><title>測試詳細頁</title><h1>測試詳細頁</h1>',contentType:'text/html; charset=utf-8'}));
  await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
  const weekly=page.locator('#weekly-picks'), groups=weekly.locator('details.weekly-category');
  await expect(weekly).toBeVisible();await expect(groups).toHaveCount(3);await expect(weekly.locator('.weekly-card')).toHaveCount(9);
  await expect(weekly).toContainText('測試主題');await expect(weekly.locator('img')).toHaveCount(0);
  for(let i=0;i<3;i++){
    const group=groups.nth(i);
    expect(await group.evaluate(d=>d.open)).toBe(true);await expect(group.locator('.weekly-card').first()).toBeVisible();
    await expect(group.locator('.weekly-card')).toHaveCount(3);
    await expect(group.locator('.weekly-browse')).toHaveAttribute('href','directory/?category='+keys[i]);
    await group.locator('summary').click();expect(await group.evaluate(d=>d.open)).toBe(false);await group.locator('summary').click();expect(await group.evaluate(d=>d.open)).toBe(true);
  }
  await groups.first().locator('.weekly-card').first().click();await expect(page.locator('h1')).toHaveText('測試詳細頁');
});

test('live weekly issue renders three groups of three text cards, only one optional theme photo and image-free detailed pages on mobile',async({page})=>{
  const issue=JSON.parse(fs.readFileSync('fun-guide/weekly/current.json','utf8'));
  if(issue.status!=='published') return;
  const keys=['sight','food','stay'];
  expect(issue.items).toHaveLength(9);expect(new Set(issue.items.map(x=>x.id)).size).toBe(9);
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',r=>r.abort());
  const weeklyImageRequests=[];
  page.on('request',r=>{if(r.resourceType()==='image'&&r.url().includes('/fun-guide/weekly/'))weeklyImageRequests.push(r.url())});
  await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
  const weekly=page.locator('#weekly-picks'), groups=weekly.locator('details.weekly-category');
  await expect(weekly).toBeVisible();await expect(groups).toHaveCount(3);await expect(weekly.locator('.weekly-card')).toHaveCount(9);
  await expect(weekly).toContainText(issue.theme);await expect(weekly.locator('.weekly-card img')).toHaveCount(0);
  if(issue.themeImage){
    const image=weekly.locator('[data-week-photo] img');
    await expect(image).toHaveCount(1);await image.scrollIntoViewIfNeeded();await expect.poll(()=>image.evaluate(im=>im.naturalWidth)).toBeGreaterThan(0);
    expect(new Set(weeklyImageRequests).size).toBe(1);
  }else await expect(weekly.locator('img')).toHaveCount(0);
  const closedWidth=await page.evaluate(()=>document.documentElement.scrollWidth);
  for(let i=0;i<3;i++){
    const group=groups.nth(i), category=keys[i], entries=issue.items.filter(x=>x.category===category);
    expect(entries).toHaveLength(3);expect(await group.evaluate(d=>d.open)).toBe(true);await expect(group.locator('.weekly-card').first()).toBeVisible();
    await expect(group.locator('.weekly-category-intro')).toHaveText(issue.categories[category].intro);
    const cards=group.locator('.weekly-card');
    for(let j=0;j<3;j++){await expect(cards.nth(j)).toContainText(entries[j].title);await expect(cards.nth(j)).toHaveAttribute('href',entries[j].detail)}
    await expect(group.locator('.weekly-browse')).toHaveAttribute('href','directory/?category='+category);
    const width=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:innerWidth,overflow:[...document.querySelectorAll('#weekly-picks,#weekly-picks *')].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().width>0).filter(e=>{const r=e.getBoundingClientRect();return r.left< -1||r.right>innerWidth+1}).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right}))}));
    expect(width.overflow,JSON.stringify(width)).toEqual([]);
    expect(width.page,'Opening a weekly group must not increase existing page scroll width').toBeLessThanOrEqual(Math.max(closedWidth,width.viewport));
    await group.locator('summary').click();expect(await group.evaluate(d=>d.open)).toBe(false);await group.locator('summary').click();expect(await group.evaluate(d=>d.open)).toBe(true);
  }
  for(const item of issue.items){
    await page.goto('fun-guide/'+item.detail,{waitUntil:'domcontentloaded'});
    await expect(page.locator('h1')).toHaveText(item.title);await expect(page.locator('article img')).toHaveCount(0);
    await expect(page.locator('article a[href*="google.com/maps"]')).toHaveCount(1);
    await expect(page.locator('article a[href*="maps.apple.com"]')).toHaveCount(1);
    await expect(page.locator('article a[href="../directory/?category='+item.category+'"]')).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});

function decodeMotionPng(buffer){
 const {inflateSync}=require('node:zlib');let pos=8,width,height,channels,parts=[];
 while(pos<buffer.length){const length=buffer.readUInt32BE(pos),type=buffer.toString('ascii',pos+4,pos+8),data=buffer.subarray(pos+8,pos+8+length);pos+=12+length;
  if(type==='IHDR'){width=data.readUInt32BE(0);height=data.readUInt32BE(4);if(data[8]!==8||data[12]!==0)throw Error('Unsupported test screenshot');channels=data[9]===6?4:data[9]===2?3:0;if(!channels)throw Error('Unsupported test screenshot colour type '+data[9]);}
  else if(type==='IDAT')parts.push(data);else if(type==='IEND')break;
 }
 const raw=inflateSync(Buffer.concat(parts)),stride=width*channels,pixels=Buffer.alloc(stride*height);let cursor=0;
 function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c}
 for(let y=0;y<height;y++){const filter=raw[cursor++];for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=channels?pixels[i-channels]:0,b=y?pixels[i-stride]:0,c=y&&x>=channels?pixels[i-stride-channels]:0;let value=raw[cursor++];if(filter===1)value+=a;else if(filter===2)value+=b;else if(filter===3)value+=Math.floor((a+b)/2);else if(filter===4)value+=paeth(a,b,c);else if(filter!==0)throw Error('Unsupported PNG filter');pixels[i]=value&255}}
 return {width,height,channels,pixels};
}
function compareMotionFrames(first,second,stableRegion){
 const a=decodeMotionPng(first),b=decodeMotionPng(second);expect([a.width,a.height,a.channels]).toEqual([b.width,b.height,b.channels]);let changed=0,stableChanged=0,stablePixels=0;
 for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){const p=(y*a.width+x)*a.channels;let delta=0;for(let c=0;c<3;c++)delta+=Math.abs(a.pixels[p+c]-b.pixels[p+c]);delta/=3;const stable=stableRegion(x/a.width,y/a.height);if(stable)stablePixels++;if(delta>5){changed++;if(stable)stableChanged++}}
 return {changed,stableChanged,stablePixels};
}
test('visible localized motion changes pixels while the mountain and still photo regions remain unchanged',async({page},testInfo)=>{
 // Two viewports × three sequential screenshot pairs, plus independent readiness and reduced-motion assertions.
 // Give the combined test time to finish; individual poll limits and all pixel/geometry assertions remain unchanged.
 test.setTimeout(90_000);
 await page.route('https://**/*',r=>r.abort());
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.locator('#heroPhoto').evaluate(i=>i.naturalWidth)).toBe(1672);
  await expect(page.locator('#heroWaveOverlay')).toHaveCount(0);
  await expect(page.locator('#heroCoastMotion')).toBeVisible();
  const cards=[{name:'coast',selector:'.cover-photo',stable:null},{name:'nozzle',selector:'.inspiration-card.taste',stable:(x,y)=>x<.40},{name:'town',selector:'.inspiration-card.culture',stable:(x,y)=>x>.9}];
  for(const {name,selector,stable} of cards){
    const card=page.locator(selector);await card.scrollIntoViewIfNeeded();await page.mouse.move(0,0);
    await expect.poll(()=>card.locator('img').evaluate(i=>i.naturalWidth)).toBeGreaterThan(0);
    if(name==='coast'){await expect.poll(()=>page.locator('.cover-photo').getAttribute('data-native-sea'),{timeout:15000}).toMatch(/playing|fallback/);await expect.poll(()=>page.locator('#seaMotion').getAttribute('data-lily-engine'),{timeout:10000}).toBe('separate-silhouettes');}
    const one=await card.screenshot({animations:'allow'});await page.waitForTimeout(1450);const two=await card.screenshot({animations:'allow'});await page.waitForTimeout(1100);const three=await card.screenshot({animations:'allow'});
    let checkStable=stable;
    if(name==='coast'){
     const r=await page.evaluate(()=>{const p=document.querySelector('.cover-photo').getBoundingClientRect(),s=document.querySelector('.coast-v32-stage').getBoundingClientRect();return {px:p.x,py:p.y,pw:p.width,ph:p.height,sx:s.x,sy:s.y,sw:s.width,sh:s.height}});
     checkStable=(x,y)=>{const X=(r.px+x*r.pw-r.sx)*1672/r.sw,Y=(r.py+y*r.ph-r.sy)*941/r.sh;
       // Still sky/forest above the mist and the actual boulder/rock interiors.
       return (X>60&&X<1050&&Y>25&&Y<145)||([[650,677,12],[790,534,7],[933,507,6],[705,698,5],[742,699,5]].some(([a,b,d])=>Math.abs(X-a)<d&&Math.abs(Y-b)<d));};
    }
    const a=compareMotionFrames(one,two,checkStable), b=compareMotionFrames(one,three,checkStable),stats=a.changed>b.changed?a:b;
    expect(stats.stablePixels).toBeGreaterThan(100);
    await testInfo.attach(width+'-'+name+'-frame-a',{body:one,contentType:'image/png'});await testInfo.attach(width+'-'+name+'-frame-b',{body:two,contentType:'image/png'});
    console.log('MOTION_PIXELS',width,name,stats);
    expect(stats.changed).toBeGreaterThan(40);
    expect(stats.stableChanged).toBeLessThanOrEqual(Math.max(30,Math.floor(stats.stablePixels*.005)));
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.coast-v32-stage')).toBeHidden();await expect(page.locator('#heroPhoto')).toBeVisible();await expect(page.locator('#foodCard .v16-card-motion')).toBeVisible();await expect(page.locator('#wallPhoto .v16-card-motion')).toBeVisible();expect(await page.evaluate(()=>matchMedia('(prefers-reduced-motion:reduce)').matches)).toBe(true);
 }
});

test('public travel guide exposes only public research and no private collection controls',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>localStorage.setItem('miaoshuFunGuide.public.v1',JSON.stringify({added:[{id:'local-test-private',name:'PRIVATE_TEST_PLACE',cat:'景點・文化',city:'台北',src:['本機新增']}],marks:['local-test-private'],visited:[]})));
 await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 const publicCount=JSON.parse(fs.readFileSync('fun-guide/directory/manifest.json','utf8')).total;
 expect(publicCount).toBeGreaterThanOrEqual(86884);
 await expect(page.locator('#pocketDirectory')).toContainText(publicCount.toLocaleString('zh-TW'));
 await expect(page.locator('#legacyResults > summary')).toHaveText('公開研究推薦・進階篩選結果');
 await page.locator('#legacyResults > summary').click();
 await expect(page.locator('#results .card').first()).toBeVisible();
 await expect(page.locator('#legacyManage,#importFile,#visitFilter,#localCount,#addDialog,#results .star,#results .visited')).toHaveCount(0);
 await expect(page.locator('#results')).not.toContainText('PRIVATE_TEST_PLACE');
 await page.locator('#search').fill('淡水老街');
 await expect(page.locator('#results')).toContainText('淡水老街');
 await page.locator('#planPlace').fill('淡水');
 await page.locator('#planForm button[type=submit]').click();
 await expect(page.locator('#planText')).toHaveValue(/規劃淡水/);
 await expect(page.locator('#planText')).not.toHaveValue(/PRIVATE_TEST_PLACE|我的候選收藏/);
 expect(JSON.parse(fs.readFileSync('fun-guide/data.json','utf8'))).toEqual([]);
 const source=JSON.parse(fs.readFileSync('fun-guide/recommendations.json','utf8'));
 expect(Object.keys(source.merged)).toHaveLength(0);
 expect(source.new.every(p=>p.id.startsWith('pub-')&&p.src.every(s=>s==='推薦'||s==='捷運參考'))).toBeTruthy();
});

async function validateWaveTravel(page){
 await page.locator('.cover-photo').scrollIntoViewIfNeeded();
 await expect.poll(()=>page.locator('.cover-photo').getAttribute('data-native-sea'),{timeout:15000}).toMatch(/playing|fallback/);
 const report=await page.evaluate(async()=>{const p=document.querySelector('.cover-photo'),v=document.querySelector('#seaNativeV27');
  const before=v.currentTime;await new Promise(r=>setTimeout(r,1100));const after=v.currentTime;
  const im=new Image();im.src='sea-video-mask-v31.webp';await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const alpha=(x,y)=>g.getImageData(x,y,1,1).data[3];
  return {state:p.dataset.nativeSea,before,after,loop:v.loop,duration:v.duration,maskRocks:[[150,213],[290,70],[433,43],[55,160],[125,190],[315,75]].map(x=>alpha(...x)),water:alpha(400,150),outlines:document.querySelectorAll('.crest-move,.shore-foam').length};
 });
 if(report.state==='playing'){expect(report.loop).toBe(true);expect(report.duration).toBeGreaterThan(56);expect(report.after-report.before).toBeGreaterThan(.7);}
 else {await expect(page.locator('#heroPhoto')).toBeVisible();expect(await page.locator('#heroCoastMotion image[href^="water-crop-v27"]').count()).toBeGreaterThan(5)}
 expect(report.maskRocks).toEqual(Array(6).fill(0));expect(report.water).toBeGreaterThan(220);expect(report.outlines).toBe(0);
 const lights=await page.locator('#wallPhoto .light').evaluateAll(elements=>elements.map(el=>{const a=el.getAnimations()[0],t=a.effect.getTiming(),dur=Number(t.duration),delay=Number(t.delay);a.pause();const points=[];for(const p of [0,.2,.35,.4,.6,.8,1]){a.currentTime=dur+delay+p*dur;const s=getComputedStyle(el),m=new DOMMatrixReadOnly(s.transform==='none'?'matrix(1,0,0,1,0,0)':s.transform);points.push({x:m.e,y:m.f,scale:m.a,brightness:Number(s.filter.match(/brightness\(([^)]+)\)/)?.[1]||1)})}return {left:parseFloat(el.style.left||getComputedStyle(el).left),duration:dur,points}}));
 expect(lights).toHaveLength(2);for(const l of lights){expect(l.left).toBeLessThan(210);expect(l.duration).toBeGreaterThanOrEqual(4500);expect(Math.max(...l.points.map(p=>p.x))-Math.min(...l.points.map(p=>p.x))).toBeLessThan(4);expect(Math.max(...l.points.map(p=>p.y))-Math.min(...l.points.map(p=>p.y))).toBeLessThan(4);expect(Math.max(...l.points.map(p=>p.scale))-Math.min(...l.points.map(p=>p.scale))).toBeGreaterThan(.12);expect(Math.max(...l.points.map(p=>p.brightness))-Math.min(...l.points.map(p=>p.brightness))).toBeGreaterThan(1)}
 console.log('WAVE_CYCLE',JSON.stringify({report,lights}));
}

test('Chromium mobile offshore crests advance continuously and wall glints stay anchored',async({page})=>{await page.route('https://**/*',r=>r.abort());await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});await expect(page.locator('#heroCoastMotion')).toBeVisible();await expect(page.locator('#travelMotionToggle')).toHaveCount(0);await validateWaveTravel(page);await page.reload();await expect(page.locator('#heroCoastMotion')).toBeVisible();});
test('coastal motion respects system reduced-motion while preserving the old preference and other sections',async({page})=>{await page.route('https://**/*',r=>r.abort());await page.emulateMedia({reducedMotion:'reduce'});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});await page.evaluate(()=>localStorage.setItem('miaoshu.travel.motion.preference.v1','off'));await page.reload();await expect(page.locator('#travelMotionToggle')).toHaveCount(0);await expect(page.locator('.coast-v32-stage')).toBeHidden();await expect(page.locator('#heroPhoto')).toBeVisible();await expect(page.locator('#wallPhoto .v16-card-motion')).toBeVisible();expect(await page.evaluate(()=>({system:matchMedia('(prefers-reduced-motion:reduce)').matches}))).toEqual({system:true});});

test('desktop travel cover spans the viewport without crop while the mobile layout remains intact',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 for(const width of [1280,1024,900,390]){
  await page.setViewportSize({width,height:900});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.locator('#heroPhoto').evaluate(i=>i.naturalWidth)).toBe(1672);
  await page.locator('.cover-photo').scrollIntoViewIfNeeded();await expect.poll(()=>page.locator('#seaMotion').getAttribute('data-lily-engine'),{timeout:10000}).toBe('separate-silhouettes');
  const b=await page.evaluate(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom}};return {image:box('#heroPhoto'),copy:box('.hero-copy'),stage:box('.coast-v32-stage'),svg:box('#heroCoastMotion'),lily:box('#seaMotion'),sun:box('#seaGold'),caption:box('.hero-photo-caption'),fit:getComputedStyle(document.querySelector('#heroPhoto')).objectFit,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}});
  expect(b.scroll).toBeLessThanOrEqual(width+1);
  const scale=b.fit==='contain'?Math.min(b.image.w/1672,b.image.h/941):Math.max(b.image.w/1672,b.image.h/941);
  const expected={x:b.image.x+(b.image.w-1672*scale)/2,y:b.image.y+(b.image.h-941*scale)/2,w:1672*scale,h:941*scale};
  for(const key of ['x','y','w','h']){expect(Math.abs(b.stage[key]-expected[key])).toBeLessThanOrEqual(1);expect(Math.abs(b.svg[key]-expected[key])).toBeLessThanOrEqual(1);}
  for(const [layer,x,y,w,h] of [[b.lily,1000,650,672,291],[b.sun,1100,245,572,350]]){expect(Math.abs(layer.x-b.stage.x-x*scale)).toBeLessThanOrEqual(1);expect(Math.abs(layer.y-b.stage.y-y*scale)).toBeLessThanOrEqual(1);expect(Math.abs(layer.w-w*scale)).toBeLessThanOrEqual(1);expect(Math.abs(layer.h-h*scale)).toBeLessThanOrEqual(1)}
  if(width>900){expect(b.image.x).toBeCloseTo(0,0);expect(Math.abs(b.image.w-b.client)).toBeLessThanOrEqual(1);expect(Math.abs(b.image.h-b.image.w*941/1672)).toBeLessThanOrEqual(1);expect(b.fit).toBe('contain');expect(b.image.y).toBeGreaterThan(b.copy.b);expect(b.caption.y).toBeGreaterThanOrEqual(b.image.b)}else{expect(b.fit).toBe('cover');expect(b.image.w).toBeLessThan(b.client);if(width===390)expect(b.image.h).toBe(195)}
 }
});

test('lily motion covers original centres and excludes flower textures from moving sea samples',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 for(const width of [1280,390]){
 await page.setViewportSize({width,height:900});await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
 await expect.poll(()=>page.locator('#seaMotion').evaluate(c=>Number(c.dataset.frames||0))).toBeGreaterThan(2);
 const r=await page.evaluate(async()=>{const c=document.querySelector('#seaMotion'),ctx=c.getContext('2d'),im=new Image();im.src='sea-video-mask-v31.webp';await im.decode();const m=document.createElement('canvas');m.width=im.width;m.height=im.height;const g=m.getContext('2d');g.drawImage(im,0,0);const data=ctx.getImageData(0,0,c.width,c.height).data;let nonzero=0;for(let i=3;i<data.length;i+=4)if(data[i])nonzero++;return {width:c.width,height:c.height,engine:c.dataset.lilyEngine,nonzero,corner:ctx.getImageData(1,1,1,1).data[3],protected:[ [1195,904],[1297,853],[1326,894],[1504,859],[1508,876],[1559,901] ].map(([x,y])=>y>=856?0:g.getImageData(x-500,y-464,1,1).data[3])};});
 expect(r.width).toBe(672);expect(r.height).toBe(291);expect(r.engine).toBe('separate-silhouettes');expect(r.nonzero).toBeGreaterThan(1000);expect(r.nonzero).toBeLessThan(r.width*r.height);expect(r.corner).toBe(0);expect(r.protected.every(x=>x<20)).toBe(true);
 }
});

test('culture reference locations use their own labels and same map/detail ID',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',route=>route.abort());
  const m=JSON.parse(fs.readFileSync('fun-guide/directory/manifest.json','utf8'));
  expect(m.stats.culture_20261226_reference.accepted).toBe(1044);
  expect(m.total).toBeGreaterThanOrEqual(86884);
  const group=m.groups.find(g=>g.path.includes('taipei-culture-reference'));
  const r=JSON.parse(fs.readFileSync('fun-guide/directory/'+group.path,'utf8'))[0];
  await page.goto('fun-guide/directory/');
  await page.locator('#pdQuery').fill(r.name);
  const card=page.locator('.pd-card').filter({hasText:r.name}).filter({hasText:'文化部藝文消費點'}).first();
  await expect(card).toContainText('藝文據點參考位置');
  await card.getByText('查看詳細介紹').click();
  await expect(card).toContainText('文化部公布據點座標僅供參考');
  await card.getByRole('link',{name:'地圖上看'}).click();
  await expect(page.locator('#detail h2')).toHaveText(r.name);
  await expect(page.locator('#detail')).toContainText('藝文據點參考位置');
  await expect(page.locator('#referenceLegend')).toContainText('來源參考位置');
});

test('public recreation sources preserve unique official reference marker and correct detail',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',route=>route.abort());
  const m=JSON.parse(fs.readFileSync('fun-guide/directory/manifest.json','utf8'));
  expect(m.total).toBeGreaterThanOrEqual(88232);
  expect(m.stats.recreation_20261226_reference.accepted).toBe(1348);
  expect(m.stats.recreation_20261226_reference.source_counts).toEqual({'npl-library':493,'taichung-park':504,'sports-recreation':351});
  const records=m.groups.filter(g=>g.path.includes('-public-recreation-reference-')).flatMap(g=>JSON.parse(fs.readFileSync('fun-guide/directory/'+g.path,'utf8')));
  const examples=[['npl-library','國資圖公共圖書館','https://data.gov.tw/dataset/99567'],['taichung-park','臺中市公園清冊','https://data.gov.tw/dataset/88288'],['sports-recreation','運動部公開運動場館','https://data.gov.tw/dataset/22849']];
  for(const [key,label,source] of examples){
    const r=records.find(x=>x.sourceKey===key);expect(r.coordinateQuality).toBe('reference');
    await page.goto('fun-guide/directory/?category=sight&city='+r.countyCode+'&q='+encodeURIComponent(r.name));
    const card=page.locator('.pd-card').filter({hasText:r.name}).filter({hasText:label}).first();
    await expect(card).toContainText('官方休閒據點參考位置（非精準入口）');
    await card.getByText('查看詳細介紹').click();
    await expect(card.locator('a[href="'+source+'"]').first()).toBeVisible();
    await expect(card).toContainText('政府公布場館或公園座標僅供參考');
    await card.getByRole('link',{name:'地圖上看'}).click();
    await expect(page.locator('#detail h2')).toHaveText(r.name);
    await expect(page.locator('#detail')).toContainText('官方休閒據點參考位置（非精準入口）');
    await expect(page.locator('#detail a[href="'+source+'"]').first()).toBeVisible();
    await expect(page.locator('#pins .reference-pin[aria-pressed="true"]')).toHaveText('約');
  }
});

test('travel hero lists all 22 counties and Miaoli opens the complete directory on mobile',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('https://**/*',route=>route.abort());
  const m=JSON.parse(fs.readFileSync('fun-guide/directory/manifest.json','utf8'));
  await page.goto('fun-guide/',{waitUntil:'domcontentloaded'});
  const actual=await page.locator('#quickRegion option').evaluateAll(options=>options.map(o=>[o.value,o.textContent.trim()]));
  expect(actual).toEqual([['all','全台灣'],...m.county_order.map(n=>[m.county_codes[n],n])]);
  expect(actual).toHaveLength(23);
  await page.locator('#quickRegion').selectOption('miaoli');
  await expect(page.locator('#quickRegion option:checked')).toHaveText('苗栗縣');
  expect(await page.locator('#quickRegionForm').evaluate(f=>f.getBoundingClientRect().right<=document.documentElement.clientWidth+1)).toBe(true);
  await page.locator('#quickGo').click();
  await expect(page).toHaveURL(/fun-guide\/directory\/\?[^#]*city=miaoli/);
  await expect(page.locator('#pdCity')).toHaveValue('miaoli');
  const count=Object.values(m.count_by_county['苗栗縣']).reduce((a,b)=>a+b,0).toLocaleString('zh-TW');
  await expect(page.locator('#pdStatus')).toContainText(count+' 個符合地點');
  await expect(page.locator('#pdResults .pd-card').first()).toContainText('苗栗縣');
  await page.locator('#pdCategory').selectOption('food');await expect(page.locator('#pdStatus')).toContainText(m.count_by_county['苗栗縣'].food.toLocaleString('zh-TW')+' 個符合地點');
  await page.locator('#pdCategory').selectOption('sight');await expect(page.locator('#pdStatus')).toContainText(m.count_by_county['苗栗縣'].sight.toLocaleString('zh-TW')+' 個符合地點');
  await page.locator('#pdCategory').selectOption('stay');await expect(page.locator('#pdStatus')).toContainText(m.count_by_county['苗栗縣'].stay.toLocaleString('zh-TW')+' 個符合地點');
});
