const { test, expect } = require('@playwright/test');
// Keep long-book UI checks observable without repeated full-novel DOM dumps.
test.use({trace:{mode:'retain-on-failure',snapshots:false,screenshots:false}});

const books = [
  { name: '浮生歲月', path: 'books/fushengsuiyue/index.html?edition=original' },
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


test('@reader Fusheng defaults to normal and the chosen fullscreen uses the approved layout', async ({page}) => {
  const path='books/fushengsuiyue/trial-20261224.html';
  await page.setViewportSize({width:1366,height:900});
  await page.goto('index.html#book');
  const card=page.locator('[data-book-id="fushengsuiyue"]');
  await expect(card.locator('.book-object')).toHaveAttribute('href',path+'#toc');
  await expect(card.locator('.book-read')).toHaveAttribute('href',path+'#toc');
  await expect(card.getByRole('link',{name:'原正式版 →'})).toHaveAttribute('href','books/fushengsuiyue/index.html?edition=original#toc');
  await card.locator('.book-read').click();
  await expect(page).toHaveURL(/\/trial-20261224\.html#toc$/);
  await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
  await expect(page.locator('#chapter-9-trial20261224-p1')).toContainText('明天上學，還要不要叫何家那幾個孩子一起走？');
  await expect(page.locator('#chapter-9-trial20261224-p1')).toContainText('別去她家門口喊。');
  const ordinary=page.locator('#chapter-11 .chapter-body p').first();
  await expect.poll(()=>ordinary.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBe(18);
  await expect.poll(()=>ordinary.evaluate(el=>el.getBoundingClientRect().width)).toBeLessThanOrEqual(700);
  await page.locator('#toc .toc a[href="#chapter-11"]').click();
  await page.locator('.reader-dock-settings summary').click();
  await page.locator('.reader-dock-settings [data-act="focus"]').click();
  await expect(page).toHaveURL(/fullscreen-trial-20261224\.html(?:\?[^#]*)?#chapter-11$/);
  await expect(page.locator('#chapter-9-trial20261224-p1')).toContainText('明天上學，還要不要叫何家那幾個孩子一起走？');
  await expect(page.locator('#chapter-9-trial20261224-p1')).toContainText('別去她家門口喊。');
  const paragraph=page.locator('#chapter-11 .chapter-body p').first();
  const font=()=>paragraph.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  await expect.poll(font).toBe(24);
  await expect.poll(()=>paragraph.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(1100);
  await expect(page.locator('#chapterSelect option')).toHaveCount(15);
  await expect(page.locator('#chapter-11-title')).toHaveText('第十章：靠岸的人');
  await page.setViewportSize({width:390,height:844});
  await expect.poll(font).toBe(22);
  await expect.poll(()=>paragraph.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(350);
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('#larger').click();
  await expect.poll(font).toBe(24);
  await page.reload();await expect.poll(font).toBe(24);
  await page.locator('#smaller').click();
  await expect.poll(font).toBe(22);
  await page.locator('#chapterSelect').selectOption('chapter-13');
  await expect(page.locator('#chapter-13-title')).toHaveText('第十二章：認得的路');
  await page.locator('#ordinaryReader').click();
  await expect(page).toHaveURL(/\/trial-20261224\.html#chapter-13$/);
  await expect(page.locator('body')).not.toHaveClass(/moonlit-focus-mode/);
  await page.goto('books/index.html');
  const shelf=page.getByRole('link',{name:'閱讀《浮生歲月》最新修訂版',exact:true});
  await expect(shelf).toHaveAttribute('href','./fushengsuiyue/');
  await shelf.click();await expect(page).toHaveURL(/trial-20261224\.html#toc$/);
  await page.goto('books/fushengsuiyue/index.html');
  await expect(page).toHaveURL(/trial-20261224\.html#toc$/);
  await page.goto('books/fushengsuiyue/index.html?edition=original');
  await expect(page.getByRole('link',{name:'閱讀修訂版（2026-12-24） →'})).toBeVisible();
  await expect(page.getByRole('link',{name:'繼續讀原正式版 →'})).toBeVisible();
});
