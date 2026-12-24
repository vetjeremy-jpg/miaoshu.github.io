const { test, expect } = require('@playwright/test');
// Keep long-book UI checks observable without repeated full-novel DOM dumps.
test.use({trace:{mode:'retain-on-failure',snapshots:false,screenshots:false}});

const books = [
  { name: '浮生歲月', path: 'books/fushengsuiyue/index.html' },
  { name: '兩種天空', path: 'books/liangzhongtiankong/index.html' },
  { name: '全校最貴的學生', path: 'books/the-bus-runs-tomorrow/index.html' },
  { name: '臺北無名夜', path: 'books/taipei-wumingye/index.html' }
];

for (const book of books) {
  test(`@reader ${book.name} keeps the core reading journey operable`, async ({ page }) => {
    if (book.name === '臺北無名夜') test.setTimeout(60000);
    await page.addInitScript(() => {
      class FakeUtterance {
        constructor(text) { this.text = text; this.lang = ''; this.rate = 1; }
      }
      const synth = {
        speaking: false, pending: false, paused: false,
        speak(u) { this.speaking = true; setTimeout(() => { this.speaking = false; u.onend?.(); }, 20); },
        cancel() { this.speaking = false; this.pending = false; this.paused = false; },
        pause() { this.paused = true; },
        resume() { this.paused = false; }
      };
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: FakeUtterance });
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synth });
    });

    await page.goto(book.path, { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#chapter-1')).toBeVisible();
    await expect(page.locator('#chapter-2')).toHaveCount(1);

    if (book.name === '全校最貴的學生' || book.name === '臺北無名夜') {
      const chapterCount = book.name === '臺北無名夜' ? 59 : 12;
      await expect(page.locator('#toc .toc a')).toHaveCount(chapterCount);
      await expect(page.locator(`#chapter-${chapterCount}`)).toContainText(book.name === '全校最貴的學生' ? '（完）' : '全書完');
      const paragraph = page.locator('#chapter-1 .chapter-body p').first();
      const fontSize = () => paragraph.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      for (const width of [320, 375, 390, 430]) {
        await page.setViewportSize({ width, height: 850 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        const before = await fontSize();
        await page.locator('#font-larger').click();
        await expect.poll(fontSize).toBeGreaterThan(before);
        await page.locator('#font-smaller').click();
        await expect.poll(fontSize).toBe(before);
      }
      await page.locator(`#toc .toc a[href="#chapter-${chapterCount}"]`).click();
      await expect(page).toHaveURL(new RegExp(`#chapter-${chapterCount}$`));
      await expect(page.locator(`#chapter-${chapterCount}`)).toBeVisible();
      if(book.name==='臺北無名夜'){
        await expect(page.locator('.chapter:visible')).toHaveCount(1);
        await expect(page.locator('#chapter-1')).toBeHidden();
        await page.locator(`#chapter-${chapterCount} a[href="#toc"]`).click();
        await page.locator('#toc .toc a[href="#chapter-1"]').click();
        await expect(page.locator('#chapter-1')).toBeVisible();
      }
    }

    await page.locator('#chapter-1 a[href="#chapter-2"]').click();
    await expect(page).toHaveURL(/#chapter-2$/);
    await page.locator('#chapter-2 a[href="#chapter-1"]').click();
    await expect(page).toHaveURL(/#chapter-1$/);

    await page.locator('.audiobook-launch-button').click();
    await expect(page.locator('#audio-play')).toBeVisible();
    await expect(page.locator('#audio-prev')).toBeVisible();
    await expect(page.locator('#audio-next')).toBeVisible();

    await page.locator('#audio-chapter').selectOption('chapter-1');
    await page.locator('#audio-play').click();
    await expect(page.locator('#audio-status')).not.toHaveText('選擇章節，按「開始朗讀」。');

    await page.locator('#audio-chapter').selectOption('chapter-2');
    await page.locator('#audio-prev').click();
    await expect(page.locator('#audio-chapter')).toHaveValue('chapter-1');
    await expect(page).toHaveURL(/#chapter-1$/);

    await page.locator('#audio-next').click();
    await expect(page.locator('#audio-chapter')).toHaveValue('chapter-2');
    await expect(page).toHaveURL(/#chapter-2$/);

    const back = page.locator('a[href="../../index.html#book"]').last();
    await expect(back).toBeVisible();
    await back.click();
    await expect(page).toHaveURL(/\/(?:index\.html)?#book$/);
    await expect(page.locator('#book')).toBeVisible();
  });
}

test('@reader Fusheng immersive trial is the visible latest route on desktop and 390px mobile', async ({page}) => {
  const path='books/fushengsuiyue/fullscreen-trial-20261224.html';
  await page.setViewportSize({width:1366,height:900});
  await page.goto('index.html#book');
  const card=page.locator('[data-book-id="fushengsuiyue"]');
  await expect(card.locator('.book-object')).toHaveAttribute('href',path+'#chapter-1');
  await expect(card.locator('.book-read').first()).toHaveAttribute('href',path+'#chapter-1');
  await expect(card.getByRole('link',{name:'原正式版 →'})).toHaveAttribute('href','books/fushengsuiyue/index.html#toc');
  await card.locator('.book-read').first().click();
  await expect(page).toHaveURL(/fullscreen-trial-20261224\.html#chapter-1$/);
  const paragraph=page.locator('#chapter-1 .chapter-body p').first();
  const font=()=>paragraph.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  await expect.poll(font).toBeGreaterThanOrEqual(30);
  await expect(page.locator('#chapterSelect option')).toHaveCount(15);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(font).toBe(24);
  await expect.poll(()=>paragraph.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(350);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'test-results/fusheng-trial-mobile-390.png'});
  await page.locator('#larger').click();
  await expect.poll(font).toBe(26);
  await page.locator('#smaller').click();
  await expect.poll(font).toBe(24);
  await page.locator('#chapterSelect').selectOption('chapter-11');
  await expect(page.locator('#chapter-11-title')).toHaveText('第十章：靠岸的人');
  await expect(page.locator('#chapter-1')).toBeHidden();
  await page.locator('#chapterSelect').selectOption('chapter-13');
  await expect(page.locator('#chapter-13-title')).toHaveText('第十二章：認得的路');
  await page.goto('books/index.html');
  await expect(page.getByRole('link',{name:'從楔子開始閱讀《浮生歲月》最新大字試讀版'})).toHaveAttribute('href','./fushengsuiyue/fullscreen-trial-20261224.html#chapter-1');
  await page.goto('books/fushengsuiyue/index.html');
  await expect(page.getByRole('link',{name:'閱讀新版大字試讀（2026-12-24） →'})).toBeVisible();
  await expect(page.getByRole('link',{name:'繼續讀原正式版 →'})).toBeVisible();
});
