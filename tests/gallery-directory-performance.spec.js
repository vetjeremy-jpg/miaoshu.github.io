const {test, expect} = require('@playwright/test');
const {readFileSync} = require('node:fs');

const data = JSON.parse(readFileSync('data/gallery-albums.json','utf8'));
const cloud = data.albums.map(a=>['#album-'+a.id,a.title,a.photos.length]);
const names = [
  ['#moonlit-red-swordswoman','月下紅衣女劍客',68], ['#xiakexing','俠客行',33],
  ['#coastal-ride','海岸策馬',17], ['#snow-sword','雪庭舞劍',10],
  ['#earlier-work','林蔭午後',3], ['#moonlit-sky','月映晚霞',1],
  ['#taipei-night','台北夜色',5], ...cloud
];
const image='<svg xmlns="http://www.w3.org/2000/svg" width="12" height="18"><rect width="12" height="18" fill="gold"/></svg>';
const checkCards = async page => {
  const cards=page.locator('.series-grid > a');
  await expect(cards).toHaveCount(17);
  expect(await cards.evaluateAll(as=>as.map(a=>[a.getAttribute('href'),a.querySelector('strong').textContent,Number(a.querySelector('small').textContent.match(/\d+/)[0])]))).toEqual(names);
};
test.beforeEach(async({page})=>{
  await page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({contentType:'image/svg+xml',body:image}));
});
test('cold directory remains complete before 831-photo JSON arrives on a narrow viewport',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  let release, blocked=false;
  await page.route('**/data/gallery-albums.json?*', async route=>{
    blocked=true;
    await new Promise(resolve=>release=resolve);
    await route.fulfill({json:data});
  });
  await page.goto('./gallery/',{waitUntil:'domcontentloaded'});
  await checkCards(page);
  await expect.poll(()=>blocked).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator('.series-grid a[href="#album-city-night-portraits"]').click();
  await expect(page.locator('.gallery-album-status')).toBeVisible();
  release();
  await expect(page.locator('#album-city-night-portraits')).toBeVisible();
  await expect(page.locator('main > .gallery:visible figure')).toHaveCount(31);
  await page.getByRole('button',{name:'從第一張開始'}).click();
  await expect(page.locator('.gallery-photo-viewer')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'‹ 相簿列表'}).click();
  await checkCards(page);
});
test('failure preserves all 17 directory entries with retry and direct links recover',async({page})=>{
  let tries=0;
  await page.route('**/data/gallery-albums.json?*',async route=>{
    if(++tries===1) await route.fulfill({status:503,body:'temporary'});
    else await route.fulfill({json:data});
  });
  await page.goto('./gallery/#album-dusk-and-spring',{waitUntil:'domcontentloaded'});
  await checkCards(page);
  await expect(page.getByRole('button',{name:'重新載入相簿'})).toBeVisible();
  await expect(page.locator('.gallery-album-status')).toContainText('完整相簿目錄仍保留');
  await page.getByRole('button',{name:'重新載入相簿'}).click();
  await expect(page.locator('#album-dusk-and-spring')).toBeVisible();
  await expect(page.locator('main > .gallery:visible figure')).toHaveCount(241);
});
test('eight second delay does not remove directory or abandon a slow mobile response',async({page})=>{
  test.setTimeout(40000);
  await page.setViewportSize({width:320,height:740});
  await page.route('**/data/gallery-albums.json?*',async route=>{
    await new Promise(resolve=>setTimeout(resolve,9500));
    await route.fulfill({json:data});
  });
  await page.goto('./gallery/',{waitUntil:'domcontentloaded'});
  await checkCards(page);
  await expect(page.locator('.gallery-album-status')).toContainText('載入較慢',{timeout:11000});
  await checkCards(page);
  await expect(page.locator('.gallery-album-status')).toBeHidden({timeout:6500});
  await page.locator('.series-grid a[href="#album-peacock-spring"]').click();
  await expect(page.locator('main > .gallery:visible figure')).toHaveCount(167);
});
test('twenty second timeout retains directory and retries without losing selected album',async({page})=>{
  test.setTimeout(45000);
  let tries=0;
  await page.route('**/data/gallery-albums.json?*',async route=>{
    if(++tries===1) {
      await new Promise(resolve=>setTimeout(resolve,21500));
      try {await route.abort();} catch {}
    } else await route.fulfill({json:data});
  });
  await page.goto('./gallery/#album-city-night-portraits',{waitUntil:'domcontentloaded'});
  await checkCards(page);
  await expect(page.locator('.gallery-album-status')).toContainText('載入較慢',{timeout:11000});
  await expect(page.getByRole('button',{name:'重新載入相簿'})).toBeVisible({timeout:14500});
  await checkCards(page);
  await page.getByRole('button',{name:'重新載入相簿'}).click();
  await expect(page.locator('#album-city-night-portraits')).toBeVisible();
  await expect(page.locator('main > .gallery:visible figure')).toHaveCount(31);
});
