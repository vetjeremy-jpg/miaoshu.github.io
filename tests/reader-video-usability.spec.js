const {test,expect}=require('@playwright/test');
test('home refreshes resumed chapter and removed bookmarks when restored',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('miaoshu-jiankangjie-tingquanyin-chapter','chapter-1');localStorage.setItem('miaoshu-jiankangjie-tingquanyin-last-read-at',String(Date.now()+100000));localStorage.setItem('miaoshu-jiankangjie-tingquanyin-bookmarks','["chapter-1"]')});
 await page.goto('./',{waitUntil:'domcontentloaded'});await page.locator('#book').scrollIntoViewIfNeeded();await expect(page.locator('#continue-link')).toHaveAttribute('href',/chapter-1$/);await expect(page.locator('#reading-list')).toBeVisible();
 await page.evaluate(()=>{localStorage.setItem('miaoshu-jiankangjie-tingquanyin-chapter','chapter-2');localStorage.setItem('miaoshu-jiankangjie-tingquanyin-bookmarks','[]');dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))});
 await expect(page.locator('#continue-link')).toHaveAttribute('href',/chapter-2$/);await expect(page.locator('#reading-list')).toBeHidden();
 await page.evaluate(()=>{localStorage.setItem('miaoshu-jiankangjie-tingquanyin-bookmarks','["chapter-3"]');dispatchEvent(new StorageEvent('storage',{key:'miaoshu-jiankangjie-tingquanyin-bookmarks'}))});await expect(page.locator('#saved-chapters a')).toHaveAttribute('href',/chapter-3$/);
});
test('chapter share cancellation and failure show feedback and restore control',async({page})=>{
 await page.addInitScript(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:()=>Promise.reject(new DOMException('test',window.testShareError||'AbortError'))})});
 await page.goto('books/jiankangjie-tingquanyin/',{waitUntil:'domcontentloaded'});const share=page.locator('#chapter-1 .chapter-tools button').first();await share.click();await expect(page.locator('#chapter-1 .chapter-share-feedback')).toContainText('已取消分享');await expect(share).toBeEnabled();
 await page.evaluate(()=>window.testShareError='NotAllowedError');await share.click();await expect(page.locator('#chapter-1 .chapter-share-feedback')).toContainText('分享未完成');await expect(share).toBeEnabled();
});
test('video supports stop, reload and a selected-video URL with a full-size poster before playback',async({page})=>{
 await page.route('**/www.youtube-nocookie.com/embed/**',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><p>Player fixture</p>'}));
 await page.route('https://www.youtube.com/iframe_api',route=>route.fulfill({contentType:'text/javascript',body:`
   window.YT={Player:class {
     constructor(frame,{events}){
       this.frame=frame;
       this.events=events;
       window.videoTestPlayer=this;
       this.state=1;
       this.rate=1;
       this.volume=100;
       this.muted=new URL(frame.src).searchParams.get('mute')==='1';
       queueMicrotask(()=>events.onReady({target:this}));
     }
     getPlayerState(){return this.state;}
     getAvailablePlaybackRates(){return [0.5,1,1.5,2];}
     getPlaybackRate(){return this.rate;}
     getVolume(){return this.volume;}
     setVolume(value){this.volume=value;}
     setPlaybackRate(rate){
       this.rate=rate;
       this.frame.dataset.playbackRate=String(rate);
       this.events.onPlaybackRateChange({data:rate});
     }
     getCurrentTime(){return Number(this.frame.dataset.seekPosition??42);}
     getDuration(){return 120;}
     isMuted(){return this.muted;}
     mute(){this.muted=true;}
     unMute(){this.muted=false;}
     seekTo(position){this.frame.dataset.seekPosition=String(position);}
     pauseVideo(){
       this.events.onStateChange({data:3});
       this.frame.dataset.hiddenWhilePausing=String(this.frame.parentElement.classList.contains('video-paused'));
       this.state=2;
       this.events.onStateChange({data:this.state});
     }
     playVideo(){this.state=1;this.events.onStateChange({data:this.state});}
     destroy(){this.frame.remove();}
   }};
   window.onYouTubeIframeAPIReady();
 `}));
 await page.goto('videos/',{waitUntil:'domcontentloaded'});const apiParams='&enablejsapi=1&origin='+encodeURIComponent(new URL(page.url()).origin);const firstId=await page.locator('.video-pick').first().getAttribute('data-video');
 await expect(page.locator('#screen')).toHaveCSS('background-size','cover');
 await expect(page.locator('#screen iframe')).toHaveCount(0);
 await page.locator('#play-video').click();
 await expect(page.locator('#screen iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/'+firstId+'?autoplay=1&playsinline=1&controls=0&loop=1&playlist='+firstId+'&mute=1'+apiParams);
 const frame=page.locator('#screen iframe');
 await page.setViewportSize({width:360,height:800});
 const controls=page.locator('.video-controls');
 const more=controls.locator('.video-more-controls');
 const toggle=more.locator('summary');
 const primary=controls.getByRole('group',{name:'播放與聲音',exact:true});
 await expect(toggle).toHaveText('更多播放選項');
 await expect(more).not.toHaveAttribute('open','');
 await expect(primary.getByRole('button')).toHaveCount(3);
 await expect(controls.getByRole('slider',{name:'播放器音量'})).toBeVisible();
 await expect(more.getByRole('button',{name:'快轉 5 秒'})).toBeHidden();
 await expect(more.getByRole('combobox',{name:'播放速度'})).toBeHidden();
 for(const width of [320,390]){
   await page.setViewportSize({width,height:800});
   const size=await controls.evaluate(el=>({
     fits:el.getBoundingClientRect().right<=innerWidth && el.scrollWidth<=el.clientWidth+1,
     heights:[...el.querySelectorAll('.video-control-group[aria-label="播放與聲音"] button,summary')].map(x=>x.getBoundingClientRect().height)
   }));
   expect(size.fits).toBe(true);
   expect(Math.min(...size.heights)).toBeGreaterThanOrEqual(48);
 }
 await toggle.press('Enter');
 await expect(more).toHaveAttribute('open','');
 for(const label of ['音量調整','播放進度','影片切換','觀看設定','停止與重新載入'])
   await expect(more.getByRole('group',{name:label,exact:true})).toBeVisible();
 await toggle.click();
 await expect(more).not.toHaveAttribute('open','');
 await expect(page.locator('#screen iframe')).toHaveCount(1);
 await page.setViewportSize({width:1280,height:720});
 await expect(frame).toHaveAttribute('allowfullscreen','');
 await expect(frame).toHaveCSS('pointer-events','none');
 await expect(frame).toHaveAttribute('tabindex','-1');
 await page.evaluate(()=>{
   window.videoTestPlayer.state=-1;
   window.videoTestPlayer.events.onAutoplayBlocked();
 });
 await expect(page.locator('#player > [role=status]')).toContainText('已阻擋自動播放');
 await controls.getByRole('button',{name:'影片播放／暫停',exact:true}).click();
 await expect(page.locator('#player > [role=status]')).toBeEmpty();
 await page.evaluate(()=>window.videoTestPlayer.events.onError());
 await expect(page.locator('#player > [role=status]')).toContainText('暫時無法播放');
 await toggle.click();
 await expect(more).toHaveAttribute('open','');
 await page.getByRole('button',{name:'重新載入影片',exact:true}).click();
 await expect(page.locator('#player > [role=status]')).toBeEmpty();
 const progress=page.getByRole('slider',{name:'影片播放進度'});
 await expect(progress).toHaveValue('42');
 await expect(page.locator('.video-progress')).toContainText('0:42 / 2:00');
 await progress.press('ArrowRight');
 await expect(frame).toHaveAttribute('data-seek-position','43');
 await progress.press('ArrowLeft');
 await expect(frame).toHaveAttribute('data-seek-position','42');
 const forward=page.getByRole('button',{name:'快轉 5 秒'});
 const rewind=page.getByRole('button',{name:'倒轉 5 秒'});
 const volume=page.getByRole('slider',{name:'播放器音量'});
 await expect(volume).toHaveValue('100');
 await page.getByRole('button',{name:'降低音量 10%'}).click();
 await expect(volume).toHaveValue('90');
 await expect.poll(()=>page.evaluate(()=>window.videoTestPlayer.isMuted())).toBe(true);
 await page.getByRole('button',{name:'增加音量 10%'}).click();
 await expect(volume).toHaveValue('100');
 await forward.click();
 await expect(frame).toHaveAttribute('data-seek-position','47');
 await rewind.click();
 await expect(frame).toHaveAttribute('data-seek-position','42');
 const speed=page.getByRole('combobox',{name:'播放速度'});
 await speed.selectOption('1.5');
 await expect(frame).toHaveAttribute('data-playback-rate','1.5');
 const enableSound=controls.getByRole('button',{name:'影片聲音',exact:true}).filter({hasText:'開啟聲音'});
 const mute=controls.getByRole('button',{name:'影片聲音',exact:true}).filter({hasText:'靜音'});
 await page.locator('#screen').press('m');
 await expect(mute).toBeEnabled();
 await page.locator('#screen').press('m');
 await expect(enableSound).toBeEnabled();
 const pause=controls.getByRole('button',{name:'影片播放／暫停',exact:true}).filter({hasText:'暫停影片'});
 await pause.click();
 await expect(frame).toHaveCount(1);
 await expect(page.locator('.video-controls')).toBeHidden();
 await expect(page.getByRole('button',{name:'繼續播放影片',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(pause).toBeEnabled();
 await page.locator('#screen').press('Space');
 await expect(page.locator('.video-controls')).toBeHidden();
 await page.locator('#screen').click();
 await expect(pause).toBeEnabled();
 await page.getByRole('button',{name:'開啟畫質選擇'}).click();
 await expect(frame).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/'+firstId+'?autoplay=1&playsinline=1&controls=1&loop=1&playlist='+firstId+'&mute=1'+apiParams);
 await expect(frame).toHaveCSS('pointer-events','auto');
 await expect(frame).toHaveAttribute('data-seek-position','42');
 await expect(page.getByRole('button',{name:'全螢幕模式'})).toBeHidden();
 await page.getByRole('button',{name:'隱藏畫質選擇'}).click();
 await expect(frame).toHaveAttribute('src',/controls=0/);
 await expect(frame).toHaveAttribute('data-seek-position','42');
 await expect(frame).toHaveCSS('pointer-events','none');
 const screen=page.locator('#screen');
 const fullscreen=page.getByRole('button',{name:'全螢幕模式'});
 await screen.press('f');
 await expect(page.locator('#screen:fullscreen')).toHaveCount(1);
 const fullscreenProgress=screen.locator('.video-progress');
 await expect(fullscreenProgress).toHaveCSS('opacity','0');
 const exitFullscreen=page.getByRole('button',{name:'退出全螢幕'});
 await expect(exitFullscreen).toHaveCSS('opacity','0');
 await page.mouse.move(60,60);
 await expect(exitFullscreen).toHaveCSS('opacity','1');
 const fullscreenAudio=screen.locator('.video-fullscreen-audio');
 await expect(fullscreenAudio).toHaveCSS('opacity','1');
 await expect(fullscreenProgress).toHaveCSS('opacity','1');
 await fullscreenProgress.locator('input').press('ArrowRight');
 await expect(frame).toHaveAttribute('data-seek-position','43');
 await fullscreenProgress.locator('input').press('ArrowLeft');
 await expect(frame).toHaveAttribute('data-seek-position','42');
 await expect(fullscreenAudio).toHaveText('開啟聲音');
 await fullscreenAudio.click();
 await expect(fullscreenAudio).toHaveText('靜音');
 await fullscreenAudio.click();
 await expect(fullscreenAudio).toHaveText('開啟聲音');
 await screen.click();
 await expect(screen).toHaveClass(/video-paused/);
 await expect(exitFullscreen).toBeHidden();
 await expect(fullscreenAudio).toBeHidden();
 await expect(fullscreenProgress).toBeHidden();
 await screen.press('ArrowRight');
 await expect(frame).toHaveAttribute('data-seek-position','47');
 await screen.press('ArrowLeft');
 await expect(frame).toHaveAttribute('data-seek-position','42');
 await expect(screen).toHaveClass(/video-paused/);
 await expect(fullscreenAudio).toBeHidden();
 await page.mouse.move(75,75);
 await expect(exitFullscreen).toBeHidden();
 await expect(frame).toHaveAttribute('data-hidden-while-pausing','true');
 await screen.click();
 await expect(screen).not.toHaveClass(/video-paused/);
 await expect(exitFullscreen).toHaveCSS('opacity','0');
 await screen.click();
 await expect(screen).toHaveClass(/video-paused/);
 await expect(exitFullscreen).toBeHidden();
 await expect(frame).toHaveAttribute('data-hidden-while-pausing','true');
 await screen.click();
 await expect(screen).not.toHaveClass(/video-paused/);
 await page.mouse.move(90,90);
 await exitFullscreen.click();
 await expect(page.locator('#screen:fullscreen')).toHaveCount(0);
 await expect(controls.locator('.video-progress')).toBeVisible();
 await page.evaluate(()=>Object.defineProperty(document,'fullscreenEnabled',{value:false}));
 await fullscreen.click();
 await expect(screen).toHaveClass(/video-fullscreen-fallback/);
 await expect(exitFullscreen).toHaveCSS('opacity','0');
 await screen.evaluate(element=>{
   element.dispatchEvent(new PointerEvent('click',{pointerType:'touch',clientY:20,bubbles:true}));
 });
 await expect(screen).not.toHaveClass(/video-paused/);
 await expect(fullscreenAudio).toHaveCSS('opacity','1');
 await expect(exitFullscreen).toHaveCSS('opacity','1');
 await screen.press('f');
 await expect(screen).not.toHaveClass(/video-fullscreen-fallback/);
 const previous=page.getByRole('button',{name:'上一部',exact:true});
 const next=page.getByRole('button',{name:'下一部',exact:true});
 await expect(previous).toBeDisabled();
 await enableSound.click();
 const nextId=await page.locator('.video-pick').nth(1).getAttribute('data-video');
 await next.click();
 await expect(page).toHaveURL(new RegExp('video='+nextId));
 await expect(page.locator('.video-pick[aria-current]')).toHaveAttribute('data-video',nextId);
 await expect(mute).toBeEnabled();
 await expect(speed).toHaveValue('1.5');
 await previous.click();
 await expect(page.locator('.video-pick[aria-current]')).toHaveAttribute('data-video',firstId);
 await expect(previous).toBeDisabled();
 const pick=page.locator('.video-pick').nth(1),id=await pick.getAttribute('data-video');await pick.click();await expect(page).toHaveURL(new RegExp('video='+id));await expect(page.locator('#screen iframe')).toHaveAttribute('src',new RegExp(id));
 await expect(screen).toBeFocused();
 await expect(mute).toBeEnabled();
 await expect(frame).not.toHaveAttribute('src',/mute=1/);
 await progress.press('ArrowRight');
 await expect(frame).toHaveAttribute('data-seek-position','43');
 await page.getByRole('button',{name:'重新載入影片',exact:true}).click();
 await expect(frame).toHaveAttribute('data-seek-position','43');
 await expect(mute).toBeEnabled();await page.getByRole('button',{name:'■ 停止播放',exact:true}).click();await expect(page.locator('#screen iframe')).toHaveCount(0);
 await page.reload();await expect(page.locator('.video-pick[aria-current]')).toHaveAttribute('data-video',id);await expect(page.locator('#screen iframe')).toHaveCount(0);await page.locator('#play-video').click();await expect(page.locator('#screen iframe')).toHaveAttribute('src','https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&controls=0&loop=1&playlist='+id+'&mute=1'+apiParams);await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));await expect(page.locator('#screen iframe')).toHaveCount(0);
 await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));await expect(page.locator('#screen.video-cover')).toBeVisible();await expect(page.locator('#screen iframe')).toHaveCount(0);await page.locator('#play-video').click();await expect(page.locator('#screen iframe')).toHaveAttribute('src',new RegExp(id));
 const jump=page.getByRole('spinbutton',{name:'影片編號'});
 await jump.fill('0');
 await jump.press('Enter');
 await expect(jump).toHaveAttribute('aria-invalid','true');
 await expect(page.locator('#video-jump-status')).toContainText('請輸入');
 await jump.fill('4');
 await jump.press('Enter');
 const fourth=await page.locator('.video-pick').nth(3).getAttribute('data-video');
 await expect(page.locator('.video-pick[aria-current]')).toHaveAttribute('data-video',fourth);
 await expect(frame).toHaveAttribute('src',new RegExp(fourth));
 await expect(screen).toBeFocused();
 await page.evaluate(()=>{
   Object.defineProperty(navigator,'clipboard',{
     configurable:true,
     value:{writeText:async url=>{window.copiedVideoUrl=url;}}
   });
 });
 await page.getByRole('button',{name:'複製目前影片連結'}).click();
 await expect(page.locator('#video-jump-status')).toHaveText('已複製影片連結。');
 expect(await page.evaluate(()=>new URL(window.copiedVideoUrl).searchParams.get('video'))).toBe(fourth);
 await page.getByRole('button',{name:'複製含時間的連結'}).click();
 const timedLink=await page.evaluate(()=>window.copiedVideoUrl);
 expect(new URL(timedLink).searchParams.get('t')).toBe('42');
 await page.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw new Error('denied');};});
 await page.getByRole('button',{name:'複製目前影片連結'}).click();
 await expect(page.locator('#video-jump-status a')).toHaveAttribute('href',new RegExp('video='+fourth));

 await page.goto(timedLink);
 await expect(page.locator('#screen.video-cover')).toBeVisible();
 await expect(frame).toHaveCount(0);
 await expect(page.locator('.video-pick[aria-current]')).toHaveAttribute('data-video',fourth);
 await page.locator('#play-video').click();
 await expect(more).not.toHaveAttribute('open','');
 await toggle.click();
 await expect(speed).toHaveValue('1.5');
 await expect(frame).toHaveAttribute('data-seek-position','42');
 await expect(page.locator('.video-pick[aria-current]')).toHaveAttribute('data-video',fourth);

});

const portraitPixel=Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64');
const comicFixtures=page=>page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({contentType:'image/gif',body:portraitPixel}));
for(const [slug,width,count,total] of [['jiankangjie-tingquanyin',320,39,39],['xia-ke-xing',390,16,32],['xia-ke-xing',1280,16,32]]){
 test('comic is portrait on arrival with edge paging and double tap return: '+slug+' '+width,async({page})=>{
  await page.setViewportSize({width,height:740});await comicFixtures(page);
  await page.goto('books/'+slug+'/comic/?view=wide#page-1');
  const art=page.locator('#art'),counter=page.locator('#counter'),seq=page.locator('#seq');
  await expect(art.locator('img')).toBeVisible();await expect(seq.locator('option')).toHaveCount(count);
  await expect(counter).toContainText('1 / '+total);
  await expect(page.locator('footer')).toContainText('連點兩下回漫畫架');
  const box=await art.boundingBox(), foot=await page.locator('footer').boundingBox();
  expect(box.height).toBeGreaterThan(500);expect(box.y+box.height).toBeLessThanOrEqual(foot.y+1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  if(slug==='xia-ke-xing')await expect(art.locator('.crop')).toHaveAttribute('data-side','left');
  await art.click({position:{x:Math.floor(box.width*.88),y:Math.floor(box.height*.5)}});
  await expect(counter).toContainText('2 / '+total);
  if(slug==='xia-ke-xing')await expect(art.locator('.crop')).toHaveAttribute('data-side','right');
  await art.click({position:{x:Math.floor(box.width*.12),y:Math.floor(box.height*.5)}});
  await expect(counter).toContainText('1 / '+total);
  await art.dblclick();
  await expect(page).toHaveURL(/\/comics\/?$/);
 });
}
test('comic keeps old chapter links, lets the user switch chapters and copy a link',async({page})=>{
 await comicFixtures(page);
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async url=>window.copiedComicUrl=url}}));
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-3');
 const seq=page.locator('#seq'), art=page.locator('#art');
 await expect(seq).toHaveValue('2');await expect(art.locator('img')).toBeVisible();
 await seq.selectOption('5');await expect(page).toHaveURL(/#page-6$/);
 await page.getByRole('button',{name:'複製本頁連結'}).click();
 await expect(page.locator('#copy')).toHaveText('已複製');
 expect(await page.evaluate(()=>window.copiedComicUrl)).toMatch(/#page-6$/);
 await page.locator('#next').focus();await page.keyboard.press('End');
 await expect(page.locator('#counter')).toContainText('39 / 39');
 await page.keyboard.press('Home');await expect(page.locator('#counter')).toContainText('1 / 39');
});
test('horizontal source resumes its last portrait half while old chapter links stay intact',async({page})=>{
 await comicFixtures(page);await page.goto('books/xia-ke-xing/comic/#page-2');
 const art=page.locator('#art'),counter=page.locator('#counter');
 await expect(counter).toContainText('3 / 32');await page.locator('#next').click();
 await expect(art.locator('.crop')).toHaveAttribute('data-side','right');
 await page.goto('books/xia-ke-xing/comic/');
 await expect(counter).toContainText('4 / 32');
 await expect(art.locator('.crop')).toHaveAttribute('data-side','right');
});

test('both comics preserve portrait reading and allow native landscape vertical scrolling without unintended turns',async({page})=>{
 const cases=[{slug:'jiankangjie-tingquanyin',w:1024,h:1536},{slug:'xia-ke-xing',w:1536,h:1024}];
 let source=null;
 await page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${source.w}" height="${source.h}"><rect width="100%" height="100%" fill="#ccc"/></svg>`}));
 for(const c of cases){
  source=c;
  await page.setViewportSize({width:390,height:844});
  await page.goto('books/'+c.slug+'/comic/#page-1',{waitUntil:'domcontentloaded'});
  const art=page.locator('#art'), img=art.locator('img'),counter=page.locator('#counter');
  await expect(img).toBeVisible();
  await expect(art).toHaveCSS('overflow-y','hidden');
  const first=await counter.innerText();
  for(const viewport of [{width:844,height:390},{width:1280,height:720}]){
   await page.setViewportSize(viewport);
   await expect(art).toHaveCSS('overflow-y','auto');
   const dimensions=await art.evaluate(a=>{const r=a.firstElementChild.getBoundingClientRect(),i=a.querySelector('img');return {height:a.clientHeight,scrollHeight:a.scrollHeight,width:r.width,ratio:r.width/r.height,naturalW:i.naturalWidth,naturalH:i.naturalHeight}});
   expect(dimensions.scrollHeight).toBeGreaterThan(dimensions.height);
   expect(dimensions.width).toBeLessThanOrEqual(c.slug==='xia-ke-xing'?c.w/2:c.w);
   expect(dimensions.ratio).toBeCloseTo((c.slug==='xia-ke-xing'?c.w/2:c.w)/c.h,2);
   expect(dimensions.naturalW).toBe(c.w);expect(dimensions.naturalH).toBe(c.h);
   const box=await art.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
   await page.mouse.wheel(0,300);
   await expect.poll(()=>art.evaluate(a=>a.scrollTop)).toBeGreaterThan(0);
   await expect(counter).toHaveText(first);
   // Moving a pressed pointer must not be interpreted as a single-page tap.
   await page.mouse.move(box.x+box.width*.7,box.y+box.height*.7);
   await page.mouse.down();
   await page.mouse.move(box.x+box.width*.7,box.y+box.height*.3,{steps:4});
   await page.mouse.up();
   await page.waitForTimeout(350);
   await expect(counter).toHaveText(first);
  }
  const box=await art.boundingBox();await page.mouse.click(box.x+box.width*.8,box.y+box.height/2);
  await expect(counter).not.toHaveText(first);
  await expect(img).toBeVisible();
  await expect.poll(()=>art.evaluate(a=>a.scrollTop)).toBe(0);
  await page.setViewportSize({width:390,height:844});
  await expect(art).toHaveCSS('overflow-y','hidden');
  await expect(img).toBeVisible();
 }
});
