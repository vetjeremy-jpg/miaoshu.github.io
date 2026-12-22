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

test('comic zoom can turn pages and returns to the selected page',async({page})=>{
 await page.setViewportSize({width:320,height:640});
 await page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')}));
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-2');
 await expect(page.locator('#chapters')).toBeEnabled();
 await page.locator('#book .page-button').first().click();
 const dialog=page.locator('#zoom');
 await expect(dialog).toBeVisible();
 const fits=await dialog.evaluate(element=>{
   const scroll=element.querySelector('#zoom-scroll').getBoundingClientRect();
   const toolbar=element.querySelector('.zoom-pages').getBoundingClientRect();
   return scroll.top>=toolbar.bottom-1&&scroll.bottom<=innerHeight+1&&scroll.height>0
     && [...element.querySelectorAll('button')].every(button=>button.getBoundingClientRect().height>=44);
 });
 expect(fits).toBe(true);
 await expect(dialog.locator('#zoom-counter')).toHaveText('2 / 39');
 await dialog.locator('#zoom-next').click();
 await expect(dialog.locator('#zoom-counter')).toHaveText('3 / 39');
 await page.keyboard.press('ArrowRight');
 await expect(dialog.locator('#zoom-counter')).toHaveText('4 / 39');
 const swipeLeft=()=>dialog.locator('#zoom-scroll').evaluate(surface=>{
   const start=new Touch({identifier:1,target:surface,clientX:240,clientY:220});
   const end=new Touch({identifier:1,target:surface,clientX:100,clientY:225});
   surface.dispatchEvent(new TouchEvent('touchstart',{touches:[start]}));
   surface.dispatchEvent(new TouchEvent('touchend',{changedTouches:[end]}));
 });
 await swipeLeft();
 await expect(dialog.locator('#zoom-counter')).toHaveText('5 / 39');
 await dialog.locator('#zoom-size').click();
 await swipeLeft();
 await expect(dialog.locator('#zoom-counter')).toHaveText('5 / 39');
 await page.keyboard.press('Escape');
 await expect(dialog).toBeHidden();
 await expect(page.locator('#chapters')).toHaveValue('4');
 await expect(page.locator('#immersive-zoom')).toBeFocused();
});

test('comic chapter selection stays synchronized in fullscreen on mobile',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')}));
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-2');
 const chapters=page.getByRole('combobox',{name:'全螢幕章節目錄'});
 await expect(chapters).toHaveValue('1');
 expect((await chapters.boundingBox()).width).toBeGreaterThan(80);
 await chapters.selectOption('12');
 await expect(page).toHaveURL(/#page-13$/);
 await page.locator('#next').click();
 await expect(chapters).toHaveValue('13');
 await page.locator('#collapse').click();
 await expect(page.locator('#chapters')).toHaveValue('13');
});

test('comic shares the current page from the mobile fullscreen toolbar',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.addInitScript(()=>{
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copiedComic=value;}}});
 });
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-6');
 const copy=page.locator('#copy-page');
 await expect(copy).toBeEnabled();
 expect((await copy.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await copy.click();
 await expect(copy).toHaveText('已複製本頁');
 expect(await page.evaluate(()=>new URL(window.copiedComic).hash)).toBe('#page-6');
 await page.locator('#next').click();
 await copy.click();
 expect(await page.evaluate(()=>new URL(window.copiedComic).hash)).toBe('#page-7');
});

test('mobile comic controls never cover the image when the toolbar wraps',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-2');
 await expect(page.locator('body')).toHaveClass(/immersive/);
 const fits=()=>page.evaluate(()=>{
   const book=document.querySelector('#book').getBoundingClientRect();
   const buttons=document.querySelector('.controls').getBoundingClientRect();
   const progress=document.querySelector('.progress').getBoundingClientRect();
   return book.bottom<=progress.top+1&&progress.bottom<=buttons.top+1;
 });
 await expect.poll(fits).toBe(true);
 await page.setViewportSize({width:430,height:700});
 await expect.poll(fits).toBe(true);
});

test('comic Home and End jump to reading boundaries without hijacking chapter selection',async({page})=>{
 await page.setViewportSize({width:1000,height:800});
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-4');
 const chapters=page.locator('#chapters');
 await expect(chapters).toHaveValue('3');
 await page.keyboard.press('End');
 await expect(page).toHaveURL(/#page-39$/);
 await expect(page.locator('#next')).toBeDisabled();
 await page.keyboard.press('Home');
 await expect(page).toHaveURL(/#page-1$/);
 await expect(page.locator('#prev')).toBeDisabled();
 await chapters.selectOption('4');
 const keyConsumed=await chapters.evaluate(select=>!select.dispatchEvent(
   new KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true})
 ));
 expect(keyConsumed).toBe(false);
 await expect(page).toHaveURL(/#page-5$/);
});

test('comic zoom keeps keyboard focus on a usable paging button at either end',async({page})=>{
 await page.setViewportSize({width:360,height:760});
 await page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({contentType:'image/gif',body:Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')}));
 await page.goto('books/jiankangjie-tingquanyin/comic/#page-38');
 await page.locator('#book .page-button').first().click();
 const prev=page.locator('#zoom-prev');
 const next=page.locator('#zoom-next');
 await next.press('Enter');
 await expect(next).toBeDisabled();
 await expect(prev).toBeFocused();
 await prev.press('Home');
 await expect(prev).toBeDisabled();
 await expect(next).toBeFocused();
});

test('both comics initialize and the horizontal comic preserves the last page after zoom and sharing',async({page})=>{
 await page.route('https://lh3.googleusercontent.com/**',route=>route.fulfill({
  contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="16"/>'
 }));
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.copiedComicUrl=value;}}});
 });
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.goto('comics/',{waitUntil:'domcontentloaded'});
 const xia=page.locator('article[data-book-id="xia-ke-xing"]');
 await expect(xia).toContainText('漫畫版全十六回');
 await xia.locator('.book-read').click();
 await expect(page.locator('#chapters')).toBeEnabled();
 await expect(page.locator('#counter')).toHaveText('1 / 16');
 await page.locator('#next').click();
 await expect(page.locator('#counter')).toHaveText('2 / 16');
 await page.locator('#prev').click();
 await expect(page.locator('#counter')).toHaveText('1 / 16');
 await page.setViewportSize({width:390,height:844});
 await page.locator('#chapters').selectOption('14');
 await page.getByRole('button',{name:'放大閱讀：第十五回',exact:true}).click();
 await expect(page.locator('#zoom')).toBeVisible();
 await expect(page.locator('#zoom-counter')).toHaveText('15 / 16');
 await page.locator('#zoom-next').click();
 await expect(page.locator('#zoom-counter')).toHaveText('16 / 16');
 await expect(page.locator('#zoom-next')).toBeDisabled();
 await expect(page.locator('#zoom-image')).toHaveAttribute('alt','第十六回');
 await page.locator('#zoom-close').click();
 await expect(page.locator('#zoom')).toBeHidden();
 await expect(page.locator('#counter')).toHaveText('16 / 16');
 await page.locator('#copy-page').click();
 const copied=await page.evaluate(()=>window.copiedComicUrl);
 expect(copied).toMatch(/#page-16$/);
 const reopened=await page.context().newPage();
 await reopened.goto(copied,{waitUntil:'domcontentloaded'});
 await expect(reopened.locator('#counter')).toHaveText('16 / 16');
 await reopened.close();
 await page.locator('.reader-exits a').last().click();
 await expect(page.locator('article[data-book-id="xia-ke-xing"]')).toBeVisible();
 await page.goto('books/jiankangjie-tingquanyin/comic/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#counter')).toHaveText('1 / 39');
 await page.locator('#book .page-button').first().click();
 await expect(page.locator('#zoom-counter')).toHaveText('1 / 39');
 await page.locator('#zoom-next').click();
 await expect(page.locator('#zoom-counter')).toHaveText('2 / 39');
 await page.locator('#zoom-prev').click();
 await expect(page.locator('#zoom-counter')).toHaveText('1 / 39');
 await page.locator('#zoom-close').click();
 await expect(page.locator('#zoom')).toBeHidden();
 expect(errors).toEqual([]);
});
