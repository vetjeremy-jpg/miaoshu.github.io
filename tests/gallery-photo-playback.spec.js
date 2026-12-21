const {test, expect} = require('@playwright/test');

for (const {hash, first, second, third, last} of [
  {hash: 'earlier-work', first: /1 ／ 3/, second: /2 ／ 3/, third: /3 ／ 3/, last: /3 ／ 3/},
  {hash: 'album-street-daylight', first: /01 ／/, second: /02 ／/, third: /03 ／/, last: /55 ／/}
]) {
  test(`photo controls can pause, resume and wrap in ${hash}`, async ({page}) => {
    await page.setViewportSize({width: 320, height: 640});
    await page.clock.install();
    const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    await page.route('**/*', route => route.request().resourceType() === 'image' ?
      route.fulfill({contentType: 'image/gif', body: pixel}) : route.continue());
    await page.goto('gallery/#' + hash);
    const start = page.getByRole('button', {name: '從第一張開始'});
    await start.click();
    const viewer = page.locator('dialog[open]');
    const count = viewer.locator('.photo-viewer-count');
    const image = viewer.locator('.photo-viewer-image');
    const play = viewer.locator('.photo-viewer-play');
    await expect(count).toHaveText(first);
    await expect(play).toBeFocused();
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(play).toHaveText('暫停');
    await page.keyboard.press('Space');
    await expect(play).toHaveText('播放');
    await page.keyboard.press('Space');
    await expect(play).toHaveText('暫停');
    const more = viewer.locator('.photo-viewer-more summary');
    const captionToggle = viewer.locator('.photo-viewer-caption-toggle');
    await expect(captionToggle).toBeHidden();
    await more.click();
    await expect(captionToggle).toBeVisible();
    const panel = await viewer.locator('.photo-viewer-more-panel').boundingBox();
    expect(panel.x).toBeGreaterThanOrEqual(0);
    expect(panel.x + panel.width).toBeLessThanOrEqual(321);
    const story = viewer.locator('.photo-viewer-caption .photo-story');
    await captionToggle.click();
    await expect(captionToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(story).toBeHidden();
    await expect(play).toHaveText('暫停');
    await page.clock.fastForward(5100);
    await expect(count).toHaveText(second);
    await expect(story).toBeHidden();
    await captionToggle.click();
    await expect(captionToggle).toHaveAttribute('aria-expanded', 'true');
    await expect(story).toBeVisible();

    await more.click();
    await image.click();
    await expect(play).toHaveText('播放');
    await page.clock.fastForward(10000);
    await expect(count).toHaveText(second);
    await image.click();
    await expect(play).toHaveText('暫停');
    await more.click();
    const speed = viewer.getByRole('combobox', {name: '照片播放速度'});
    await speed.selectOption('3');
    await page.clock.fastForward(3100);
    await expect(count).toHaveText(third);

    const next = viewer.locator('.photo-viewer-next');
    const imageBox = await image.boundingBox();
    const nextBox = await next.boundingBox();
    const playBox = await play.boundingBox();
    expect(playBox.y).toBe(nextBox.y);
    expect(nextBox.y).toBeGreaterThanOrEqual(imageBox.y + imageBox.height - 1);
    await next.click();
    await expect(play).toHaveText('暫停');
    await page.keyboard.press('ArrowLeft');
    await expect(count).toHaveText(third);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(count).toHaveText(first);
    await page.keyboard.press('ArrowLeft');
    await expect(count).toHaveText(last);
    await more.click();
    const jump = viewer.getByRole('combobox', {name:'跳到指定照片'});
    await expect(jump).toHaveValue(String(await jump.locator('option').count()-1));
    await jump.selectOption('1');
    const title = (await viewer.locator('.photo-viewer-caption h2').textContent()).trim().replace(/^\d+\s*[｜|]\s*/, '');
    await expect(jump.locator('option:checked')).toHaveText('第 2 張 · ' + title);
    await expect(count).toHaveText(second);
    await jump.selectOption(String(await jump.locator('option').count()-1));
    await expect(count).toHaveText(last);
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
    await page.clock.fastForward(3100);
    await expect(count).toHaveText(first);
    await expect(play).toHaveText('暫停');
    await jump.selectOption(String(await jump.locator('option').count()-1));
    await image.evaluate(img => {
      const start = new Touch({identifier: 1, target: img, clientX: 200, clientY: 200});
      const end = new Touch({identifier: 1, target: img, clientX: 100, clientY: 204});
      img.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, touches: [start]}));
      img.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, changedTouches: [end]}));
    });
    await expect(count).toHaveText(first);
    await expect(play).toHaveText('暫停');
    await page.keyboard.press('Escape');
    await expect(more).toBeFocused();
    await expect(jump).toBeHidden();
    await expect(viewer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(start).toBeFocused();

    const photo = page.locator('main > .gallery:visible figure > a').nth(1);
    // Some touch browsers keep focus on the previous button when a photo link is tapped.
    await photo.evaluate(link => link.addEventListener('mousedown', event => event.preventDefault(), {once: true}));
    await photo.click();
    await expect(count).toHaveText(second);
    await page.keyboard.press('Escape');
    await expect(photo).toBeFocused();
  });
}

test('single-photo albums hide playback and paging controls', async ({page}) => {
  await page.goto('gallery/#moonlit-sky');
  await page.getByRole('button', {name: '放大觀看', exact: true}).click();
  const viewer = page.locator('dialog[open]');
  await expect(viewer.locator('.photo-viewer-play')).toBeHidden();
  await expect(viewer.locator('.photo-viewer-speed')).toBeHidden();
  await expect(viewer.locator('.photo-viewer-prev')).toBeHidden();
  await expect(viewer.locator('.photo-viewer-next')).toBeHidden();
  await viewer.locator('.photo-viewer-close').click();
  await expect(viewer).toHaveCount(0);
});

test('full-screen photo view hides controls and restores them without closing the album', async ({page}) => {
  await page.setViewportSize({width: 390, height: 740});
  // Simulate a browser that can expand the photo to its viewport only.
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', {value: false}));
  await page.goto('gallery/#earlier-work', {waitUntil: 'domcontentloaded'});
  await page.getByRole('button', {name: '從第一張開始'}).click();
  const viewer = page.locator('dialog[open]');
  const fullscreen = viewer.getByRole('button', {name: '全螢幕', exact: true});
  await fullscreen.click();
  await expect(viewer.locator('button:visible, select:visible')).toHaveCount(0);
  await expect(viewer.locator('.photo-viewer-caption')).toBeHidden();
  const image = viewer.locator('.photo-viewer-image');
  await expect(image).toBeVisible();
  await image.click({position: {x: 100, y: 20}});
  await expect(fullscreen).toBeHidden();
  await expect(viewer.locator('.photo-viewer-play')).toHaveText('播放');
  await image.click({position: {x: 100, y: 20}});
  await expect(viewer.locator('.photo-viewer-play')).toHaveText('暫停');
  await image.click({position: {x: 100, y: 20}});
  await page.keyboard.press('End');
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('3 ／ 3');
  await page.keyboard.press('Home');
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('1 ／ 3');
  await page.keyboard.press('ArrowRight');
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('2 ／ 3');
  await page.keyboard.press('Escape');
  await expect(fullscreen).toBeFocused();
  await expect(viewer).toBeVisible();
  await fullscreen.click();
  await image.evaluate(img => {
    const start = new Touch({identifier: 1, target: img, clientX: 140, clientY: 150});
    const end = new Touch({identifier: 1, target: img, clientX: 145, clientY: 250});
    img.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, touches: [start]}));
    img.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, changedTouches: [end]}));
  });
  await expect(fullscreen).toBeVisible();
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('2 ／ 3');
  await fullscreen.click();
  await viewer.locator('.photo-viewer-stage').evaluate(stage => {
    const tap = new Touch({identifier: 1, target: stage, clientX: 100,
      clientY: stage.getBoundingClientRect().top + 15});
    stage.dispatchEvent(new TouchEvent('touchstart', {bubbles: true, touches: [tap]}));
    stage.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, changedTouches: [tap]}));
  });
  await expect(fullscreen).toBeFocused();
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('2 ／ 3');
});

test('gallery remembers playback speed and caption preference after reload',async ({page})=>{
  await page.goto('gallery/#earlier-work');
  const start=page.getByRole('button',{name:'從第一張開始'});
  await start.click();
  const viewer=page.locator('dialog[open]');
  await viewer.locator('.photo-viewer-more summary').click();
  await viewer.getByRole('combobox',{name:'照片播放速度'}).selectOption('8');
  await viewer.getByRole('button',{name:'隱藏說明'}).click();
  await page.reload();
  await start.click();
  await viewer.locator('.photo-viewer-more summary').click();
  await expect(viewer.getByRole('combobox',{name:'照片播放速度'})).toHaveValue('8');
  await expect(viewer.getByRole('button',{name:'顯示說明'})).toHaveAttribute('aria-expanded','false');
});

test('photo failure in full-screen reveals media controls and focuses retry', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(document, 'fullscreenEnabled', {value: false}));
  const pixel = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
  await page.route('**/*', route => {
    if (route.request().resourceType() !== 'image') return route.continue();
    const url = decodeURIComponent(route.request().url());
    return /photo-04\.webp|04_43_25\.png/.test(url) ? route.abort() :
      route.fulfill({contentType: 'image/gif', body: pixel});
  });
  await page.goto('gallery/#earlier-work', {waitUntil: 'domcontentloaded'});
  await page.getByRole('button', {name: '從第一張開始'}).click();
  const viewer = page.locator('dialog[open]');
  const full = viewer.getByRole('button', {name: '全螢幕', exact: true});
  await page.keyboard.press('f');
  await expect(full).toBeHidden();
  await page.keyboard.press('f');
  await expect(full).toBeFocused();
  await page.keyboard.press('f');
  await page.keyboard.press('ArrowRight');
  await expect(full).toBeVisible();
  await expect(viewer.getByRole('button', {name: '重試照片'})).toBeFocused();
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('2 ／ 3');
});

test('a slow built-in photo offers retry while preserving its preview and position', async ({page}) => {
  await page.clock.install();
  let finish;
  await page.route('**/*04_36_27.png', async route => {
    await new Promise(resolve => { finish = resolve; });
    await route.fulfill({path: 'assets/optimized/photo-03.webp', contentType: 'image/webp'});
  });
  await page.goto('gallery/#earlier-work', {waitUntil: 'domcontentloaded'});
  await page.getByRole('button', {name: '從第一張開始'}).click();
  const viewer = page.locator('dialog[open]');
  const image = viewer.locator('.photo-viewer-image');
  const retry = viewer.getByRole('button', {name: '重試照片'});
  await expect(image).toBeVisible();
  await expect.poll(() => typeof finish).toBe('function');
  await viewer.getByRole('button', {name: '暫停照片播放'}).click();
  await page.clock.fastForward(8100);
  await expect(retry).toBeVisible();
  await expect(image).toBeVisible();
  await retry.click();
  await expect(viewer.locator('.photo-viewer-count')).toHaveText('1 ／ 3');
  finish();
  await expect(image).toHaveAttribute('src', /04_36_27\.png$/);
  await expect(retry).toBeHidden();
  await expect(image).toBeVisible();
});

test('gallery ignores a swipe that becomes a multi-touch gesture', async ({page}) => {
  await page.goto('gallery/#earlier-work', {waitUntil: 'domcontentloaded'});
  await page.getByRole('button', {name: '從第一張開始'}).click();
  const viewer = page.locator('dialog[open]');
  await viewer.getByRole('button', {name: '暫停照片播放'}).click();
  const stage = viewer.locator('.photo-viewer-stage');
  const count = viewer.locator('.photo-viewer-count');
  await stage.evaluate(element => {
    const finger = (identifier, clientX) => new Touch({identifier, clientX, clientY: 100, target: element});
    const send = (type, touches, changedTouches = []) =>
      element.dispatchEvent(new TouchEvent(type, {touches, changedTouches, bubbles: true}));
    send('touchstart', [finger(1, 200)]);
    send('touchmove', [finger(1, 190), finger(2, 185)]);
    send('touchend', [], [finger(1, 90)]);
  });
  await expect(count).toHaveText('1 ／ 3');
  await stage.evaluate(element => {
    const finger = clientX => new Touch({identifier: 1, clientX, clientY: 100, target: element});
    element.dispatchEvent(new TouchEvent('touchstart', {touches: [finger(200)], bubbles: true}));
    element.dispatchEvent(new TouchEvent('touchend', {changedTouches: [finger(90)], bubbles: true}));
  });
  await expect(count).toHaveText('2 ／ 3');
});
