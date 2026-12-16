const {test,expect}=require('@playwright/test');
const routes={'cat-island':'#start','crystal-vault':'[data-move="U"]','night-train':'[data-object="coat"]','star-runner':'#jump','prism-garden':'#mirror-1'};
async function instrument(page,missing=false){
 await page.addInitScript(({missing})=>{
  window.__soundCalls={starts:0,stops:0};
  if(missing){window.Audio=undefined;window.AudioContext=undefined;window.webkitAudioContext=undefined;return;}
  const play=HTMLMediaElement.prototype.play,pause=HTMLMediaElement.prototype.pause;
  HTMLMediaElement.prototype.play=function(){window.__soundCalls.starts++;return play.call(this);};
  HTMLMediaElement.prototype.pause=function(){window.__soundCalls.stops++;return pause.call(this);};
 },{missing});
}
for(const [route,selector] of Object.entries(routes))test(`sound follows the first game action in ${route}`,async({page})=>{
 await instrument(page);await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('moonlit-game-sound-v1',JSON.stringify({muted:true,volume:0})));
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('games/'+route+'/');
 await expect(page.locator('#sound-toggle,#sound-volume,#sound-test')).toHaveCount(0);
 expect(await page.evaluate(()=>window.__soundCalls.starts)).toBe(0);
 await page.locator(selector).click();
 await expect.poll(()=>page.evaluate(()=>window.__soundCalls.starts)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});
test('no AudioContext or localStorage still permits play',async({page})=>{
 await instrument(page,true);
 await page.addInitScript(()=>{Storage.prototype.getItem=()=>{throw Error('denied')};Storage.prototype.setItem=()=>{throw Error('denied')};});
 await page.goto('games/crystal-vault/');await page.locator('[data-move="U"]').click();
 await expect(page.locator('#score')).toContainText('1 步');
});
test('long entrance flourish is silent until the circle is activated',async({page})=>{
 await page.addInitScript(()=>{
  window.__chime={starts:[],ends:[]};
  const start=OscillatorNode.prototype.start, stop=OscillatorNode.prototype.stop;
  OscillatorNode.prototype.start=function(t,...args){window.__chime.starts.push(t);return start.apply(this,[t,...args]);};
  OscillatorNode.prototype.stop=function(t,...args){window.__chime.ends.push(t);return stop.apply(this,[t,...args]);};
 });
 await page.goto('games/');
 expect(await page.evaluate(()=>window.__chime.starts.length)).toBe(0);
 await page.locator('#ring-entrance-label').click();
 expect(await page.evaluate(()=>window.__chime.starts.length)).toBe(0);
 await page.locator('#hall-entry').click();
 await expect.poll(()=>page.evaluate(()=>window.__chime.starts.length)).toBe(9);
 expect(await page.evaluate(()=>Math.max(...window.__chime.ends)-Math.min(...window.__chime.starts))).toBeGreaterThan(2.7);
 await expect(page.locator('.cover-activation-ring')).toHaveCount(4);
 await expect(page.locator('#hall-entry')).toHaveAttribute('aria-expanded','true');
});
test('radio plays the opening clip from the first tape action',async({page})=>{
 await instrument(page);await page.goto('games/radio/');
 expect(await page.evaluate(()=>window.__soundCalls.starts)).toBe(0);
 await expect(page.locator('#sound,#native-check')).toHaveCount(0);
 await page.locator('#first-tape').click();
 await expect.poll(()=>page.evaluate(()=>window.__soundCalls.starts)).toBeGreaterThan(0);
 await expect(page.locator('#tape-audio')).toHaveAttribute('src',/call[.]mp3/);
});
for(const route of ['cat-island/','cat-island/relaxed.html','crystal-vault/','night-train/','star-runner/','prism-garden/','moonlight-island/','mist-island/','classic.html'])test(`exit and restart execute in ${route}`,async({page})=>{
 await page.setViewportSize({width:390,height:700});await page.goto('games/'+route);
 // Dismiss initial onboarding so the persistent in-game controls are exercised.
 await page.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 const bar=page.locator('nav.game-actions'),restart=bar.locator('button');
 const box=await restart.boundingBox();expect(box.y).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(700);
 await restart.click();
 if(route==='classic.html'){await expect(page.locator('#game-restart-choice')).toBeVisible();await page.locator('[data-classic-restart="story-restart"]').click();await expect(page.locator('#game-restart-choice')).not.toBeVisible();}
 else if(route.includes('moonlight')||route.includes('mist-island')){await expect(page.locator('#restart-confirm')).toBeVisible();await page.locator('#confirm-restart').click();await expect(page.locator('#restart-confirm')).not.toBeVisible();}
 else{const yes=page.locator(route.includes('relaxed')?'#reset-yes':'#yes');await expect(yes).toBeVisible();await yes.click();await expect(yes).not.toBeVisible();}
 await bar.locator('a').click();await expect(page).toHaveURL(/\/games\/$/);
});
