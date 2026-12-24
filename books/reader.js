(()=>{
// Keep controls recoverable when the service stalls, including its JSON body.
const requestLikes=async(url,options={})=>{const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),4000);try{const response=await fetch(url,{...options,signal:controller.signal});const data=await response.json();if(!response.ok)throw Error(data.message||'按讚暫時無法使用。');return data}catch(error){if(error.name==='AbortError')throw Error('連線逾時，請稍後再試。');throw error}finally{clearTimeout(timer)}};
/* Shared reader behavior for every novel page. Set data-book-id and data-book-title on body. */
(()=>{
 if(window.__moonlitReaderLoaded)return;
 window.__moonlitReaderLoaded=true;
 // Native links remain usable in focus mode, deep chapters, and during service stalls.
 const exitNav=document.createElement('nav');exitNav.className='reader-exit-nav';exitNav.setAttribute('aria-label','離開閱讀');
 exitNav.innerHTML='<a href="/miaoshu.github.io/">← 回首頁</a><a href="/miaoshu.github.io/#book">回小說書架 →</a>';
 const exitStyle=document.createElement('style');exitStyle.textContent='.reader-exit-nav{position:fixed;inset:auto 0 0;z-index:2000;display:flex;justify-content:space-between;gap:12px;padding:8px max(12px,env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:#101a22;border-top:1px solid #c5ab7744}.reader-exit-nav a{display:inline-flex;align-items:center;min-height:44px;padding:0 12px;color:#dfc28e;text-decoration:none;font:600 14px/1.5 -apple-system,sans-serif;border:1px solid #bfa37466;border-radius:6px}.moonlit-reader-dock{bottom:calc(78px + env(safe-area-inset-bottom))!important}.reader-audio-quick{bottom:calc(144px + env(safe-area-inset-bottom))!important}body[data-book-id]{padding-bottom:calc(82px + env(safe-area-inset-bottom))}';
 document.head.append(exitStyle);
 const controlTouchStyle=document.createElement('style');controlTouchStyle.textContent='body[data-book-id] :is(button,.reader-exit-nav a,.toc a,.chapter-nav a){min-height:48px;touch-action:manipulation}body[data-book-id] button:disabled{opacity:.55;cursor:not-allowed}body[data-book-id] button:active:not(:disabled){filter:brightness(1.14)}';
 document.head.append(controlTouchStyle);document.body.append(exitNav);

 const chapters=[...document.querySelectorAll('.chapter[id]')];
 const chapterLinks=new Map([...document.querySelectorAll('#toc .toc a[href^="#chapter-"]')].map(link=>[link.hash,link]));
 let activeChapterLink=document.querySelector('#toc .toc a[aria-current="location"]');
 const chapterIndexes=new Map(chapters.map((chapter,index)=>[chapter,index]));
 const chapterView=document.body.dataset.bookId==='taipei-wumingye';
 let visibleChapter, chapterNavigated=false;
 function revealChapter(target){
  if(!chapterView||!target)return;
  const selected=target.matches('.chapter[id]')?target:target.closest('.chapter[id]');
  if(!selected||selected===visibleChapter)return;
  if(visibleChapter){visibleChapter.hidden=true;selected.hidden=false}
  else chapters.forEach(chapter=>{chapter.hidden=chapter!==selected});
  visibleChapter=selected;
 }
 if(chapterView){const initial=document.getElementById(location.hash.slice(1));revealChapter(initial?.closest('.chapter[id]')||chapters[0])}
 // Use exact chapter geometry and an immediate jump, including repeat clicks.
 // Native links remain available when JavaScript is disabled.
 function jumpToTarget(target){
  chapterNavigated=true;
  if(target.id==='toc'&&focused)exitFocus(false);
  revealChapter(target);
  const selected=target.closest('.chapter[id]');
  // Safari must not inherit the page's smooth-scroll animation for chapter jumps.
  const root=document.documentElement,previous=root.style.scrollBehavior;
  root.style.scrollBehavior='auto';
  const header=document.querySelector('.topbar');
  const offset=(header?.getBoundingClientRect().height||0)+16;
  const top=target.getBoundingClientRect().top+scrollY-offset;
  window.scrollTo({top:Math.max(0,top),behavior:'auto'});
  root.style.scrollBehavior=previous;
  const heading=target.querySelector('h2')||target;
  heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
  const link=chapterLinks.get('#'+(selected||target).id);
  if(activeChapterLink!==link){
   activeChapterLink?.removeAttribute('aria-current');
   link?.setAttribute('aria-current','location');
   activeChapterLink=link;
  }
  if(selected){
   rememberChapter(selected.id);
   document.dispatchEvent(new CustomEvent('moonlit:chapterchange',{detail:{id:selected.id}}));
  }
  syncDockNavigation(selected);
 }
 window.__moonlitNavigateChapter=jumpToTarget;
 function hashTarget(){
  let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return null}
  const target=document.getElementById(id);
  return target&&(target.closest('.chapter[id]')||id==='toc')?target:null;
 }
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('a[href^="#"]');if(!link||link.hasAttribute('download')||link.target)return;
  const url=new URL(link.href,location.href);
  let id;try{id=decodeURIComponent(url.hash.slice(1))}catch{return}
  const target=document.getElementById(id);
  if(!target||!(target.closest('.chapter[id]')||id==='toc'))return;
  event.preventDefault();
  if(location.hash!==url.hash)history.pushState(null,'',url.hash);
  jumpToTarget(target);
 });
 addEventListener('hashchange',()=>{const target=hashTarget();if(target)jumpToTarget(target)});
 // Deferred reader enhancements may add content above a deep link.
 addEventListener('load',()=>{if(chapterNavigated)return;const target=hashTarget();if(target)jumpToTarget(target)},{once:true});
 const bookId=document.body.dataset.bookId||'novel';
 const bookTitle=document.body.dataset.bookTitle||document.querySelector('h1')?.textContent||'喵叔小說';
 const prefix='miaoshu-'+bookId+'-';
 const get=(key)=>{try{return localStorage.getItem(prefix+key)}catch(e){return null}};
 const set=(key,value)=>{try{localStorage.setItem(prefix+key,value);return true}catch(e){return false}};
 /* Reader comfort: local-only spacing and distraction-free mode. */
 const comfort=document.createElement('div');comfort.className='moonlit-reader-comfort';comfort.setAttribute('role','group');comfort.setAttribute('aria-label','閱讀舒適度設定');
 const spacing=document.createElement('button');spacing.type='button';spacing.textContent='行距：舒適';
 const focus=document.createElement('button');focus.type='button';focus.className='moonlit-focus-toggle';focus.textContent='專注閱讀';
 comfort.append(spacing,focus);(document.querySelector('#continue-reading')||document.querySelector('#toc')||document.querySelector('main'))?.before(comfort);
 let wide=get('wide-spacing')==='1';function applySpacing(){document.body.classList.toggle('moonlit-wide-spacing',wide);spacing.textContent=wide?'行距：寬鬆':'行距：舒適';spacing.setAttribute('aria-pressed',String(wide));spacing.setAttribute('aria-label',wide?'切換為舒適行距；目前寬鬆':'切換為寬鬆行距；目前舒適')}applySpacing();spacing.addEventListener('click',()=>{wide=!wide;set('wide-spacing',wide?'1':'0');applySpacing()});
 let focused=false; // Normal reading opens normally; immersion is a fresh explicit choice.
 const focusFontKey='moonlit-focus-font-adjust-v2';let focusAdjust=0;try{focusAdjust=Math.max(-6,Math.min(12,Number(localStorage.getItem(focusFontKey))||0))}catch(e){}
 // Only a direct reader action requests the native Fullscreen API. Restoring
 // an old device-local focus preference never surprises readers with fullscreen.
 const fullscreenRoot=document.documentElement;
 const fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
 const requestFullscreen=fullscreenRoot.requestFullscreen||fullscreenRoot.webkitRequestFullscreen;
 const exitFullscreen=document.exitFullscreen||document.webkitExitFullscreen;
 let fullscreenPending=false,fullscreenOwned=false,transitionAnchor=null,focusGeneration=0,noticeTimer;
 const immersiveExit=document.createElement('button');immersiveExit.type='button';immersiveExit.className='reader-immersive-exit';immersiveExit.textContent='退出沉浸';immersiveExit.setAttribute('aria-label','退出沉浸式全螢幕閱讀');immersiveExit.hidden=true;
 const immersiveTip=document.createElement('div');immersiveTip.className='reader-immersive-tip';immersiveTip.setAttribute('role','status');immersiveTip.hidden=true;
 const immersiveStyle=document.createElement('style');immersiveStyle.textContent='body[data-book-id] .reader-immersive-exit{position:fixed;top:calc(8px + env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));z-index:2050;min-height:48px;padding:0 12px;background:#101a22;color:#dfc28e;border:1px solid #bfa37488;border-radius:8px;font:600 14px/1.4 system-ui,sans-serif;cursor:pointer}.reader-immersive-tip{position:fixed;top:calc(66px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:2100;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);padding:8px 12px;background:#101a22;color:#e6d3ad;border:1px solid #bfa37488;border-radius:8px;font:14px/1.5 system-ui,sans-serif;pointer-events:none}.reader-immersive-exit[hidden],.reader-immersive-tip[hidden]{display:none!important}html[data-reading-theme="paper"] .reader-immersive-exit{background:#faf6ee;color:#604824;border-color:#806538}html:fullscreen{background:#071521}html[data-reading-theme="paper"]:fullscreen{background:#eee8dc}html:-webkit-full-screen{background:#071521}html[data-reading-theme="paper"]:-webkit-full-screen{background:#eee8dc}';
 const immersiveType=document.createElement('div');immersiveType.className='reader-immersive-type';immersiveType.hidden=true;immersiveType.setAttribute('role','group');immersiveType.setAttribute('aria-label','全螢幕閱讀字級');immersiveType.innerHTML='<button type="button" data-focus-size="less" aria-label="縮小全螢幕文字">A−</button><button type="button" data-focus-size="more" aria-label="放大全螢幕文字">A＋</button>';
 document.head.append(immersiveStyle);document.body.append(immersiveExit,immersiveTip,immersiveType);
 fullscreenRoot.style.setProperty('--focus-adjust',focusAdjust+'px');
 function syncImmersiveType(){immersiveType.hidden=!focused;immersiveType.querySelector('[data-focus-size="less"]').disabled=focusAdjust<=-6;immersiveType.querySelector('[data-focus-size="more"]').disabled=focusAdjust>=12}
 function changeFocusFont(delta,reset=false){const anchor=captureReadingAnchor();focusAdjust=reset?0:Math.max(-6,Math.min(12,focusAdjust+delta));fullscreenRoot.style.setProperty('--focus-adjust',focusAdjust+'px');try{localStorage.setItem(focusFontKey,String(focusAdjust))}catch(e){}syncImmersiveType();window.__moonlitSyncFontControls?.();restoreReadingAnchor(anchor)}
 immersiveType.querySelector('[data-focus-size="less"]').addEventListener('click',()=>changeFocusFont(-2));
 immersiveType.querySelector('[data-focus-size="more"]').addEventListener('click',()=>changeFocusFont(2));
 function explainImmersion(message){clearTimeout(noticeTimer);immersiveTip.textContent=message;immersiveTip.hidden=false;noticeTimer=setTimeout(()=>immersiveTip.hidden=true,5000)}
 function clearImmersionNotice(){clearTimeout(noticeTimer);immersiveTip.hidden=true}
 // Preserve the reading line, not the raw page scroll offset: hiding the
 // directory, intro, and header can shift a chapter by thousands of pixels.
 function readingLine(){return Math.min(120,innerHeight*.25)}
 function captureReadingAnchor(){
  const line=readingLine(),chapter=chapterAtReadingLine(line)||chapters.find(c=>!c.hidden);
  if(!chapter)return null;
  const parts=[...chapter.querySelectorAll('h2,.chapter-body p')],node=parts.find(p=>p.getBoundingClientRect().bottom>line)||parts.at(-1)||chapter;
  const rect=node.getBoundingClientRect();
  return {node,fraction:rect.height?Math.max(0,Math.min(1,(line-rect.top)/rect.height)):0};
 }
 function restoreReadingAnchor(anchor){
  if(!anchor?.node.isConnected)return;
  const rect=anchor.node.getBoundingClientRect();
  const previous=fullscreenRoot.style.scrollBehavior;fullscreenRoot.style.scrollBehavior='auto';
  window.scrollTo({top:Math.max(0,scrollY+rect.top+rect.height*anchor.fraction-readingLine()),behavior:'auto'});
  fullscreenRoot.style.scrollBehavior=previous;
 }
 function syncQuickFocus(){const button=document.querySelector('.moonlit-reader-dock [data-act="focus"]');if(!button)return;button.setAttribute('aria-pressed',String(focused));button.setAttribute('aria-label',focused?'退出專注閱讀':'啟用專注閱讀');button.title=focused?'退出專注閱讀':'啟用專注閱讀（全螢幕）';button.textContent=focused?'退出專注':'專注閱讀'}
 function applyFocus(){document.body.classList.toggle('moonlit-focus-mode',focused);focus.textContent=focused?'退出專注閱讀':'專注閱讀（全螢幕）';focus.setAttribute('aria-pressed',String(focused));focus.setAttribute('aria-label',focused?'退出專注閱讀':'啟用專注閱讀');immersiveExit.hidden=!focused;syncImmersiveType();syncQuickFocus();window.__moonlitSyncFontControls?.()}
 function updateFocus(value,anchor){focused=value;applyFocus();restoreReadingAnchor(anchor)}
 function leaveNativeFullscreen(){
  if(!fullscreenOwned||fullscreenElement()!==fullscreenRoot||!exitFullscreen)return;
  function onExitFailure(){
   if(fullscreenElement()===fullscreenRoot&&fullscreenOwned){updateFocus(true,captureReadingAnchor());explainImmersion('系統全螢幕未退出，請再試一次或按 Esc。')}
  }
  try{Promise.resolve(exitFullscreen.call(document)).catch(onExitFailure)}catch(e){onExitFailure()}
 }
 function exitFocus(preserve=true){
  ++focusGeneration;const anchor=preserve?captureReadingAnchor():null;transitionAnchor=anchor;clearImmersionNotice();updateFocus(false,anchor);
  if(fullscreenOwned)leaveNativeFullscreen();
 }
 function enterFocus(){
  if(bookId==='fushengsuiyue-trial-20261224'){
   const anchor=captureReadingAnchor(),hashChapter=chapters.find(c=>'#'+c.id===location.hash),chapter=hashChapter||anchor?.node.closest('.chapter')||chapters.find(c=>!c.hidden)||chapters[0];
   const target=new URL('./fullscreen-trial-20261224.html',location.href);
   target.hash=chapter?.id||'chapter-1';
   if(anchor?.node.id&&chapter?.contains(anchor.node)&&anchor.node.matches('.chapter-body p'))target.searchParams.set('line',anchor.node.id);
   location.assign(target.href);return;
  }
  const generation=++focusGeneration,anchor=captureReadingAnchor();transitionAnchor=anchor;updateFocus(true,anchor);
  const fullscreenDisabled=fullscreenRoot.requestFullscreen?document.fullscreenEnabled===false:document.webkitFullscreenEnabled===false;
  if(!requestFullscreen||!exitFullscreen||fullscreenDisabled){
   transitionAnchor=null;explainImmersion('此瀏覽器不支援系統全螢幕，已進入頁內沉浸閱讀。');return;
  }
  if(fullscreenElement()){transitionAnchor=null;return} // Never take ownership of an existing video or other fullscreen.
  fullscreenPending=generation;
  function onRequestFailure(){
   if(fullscreenPending===generation)fullscreenPending=false;if(generation!==focusGeneration||!focused)return;
   transitionAnchor=null;restoreReadingAnchor(anchor);explainImmersion('系統全螢幕未啟用，已改為頁內沉浸閱讀。');
  }
  try{Promise.resolve(requestFullscreen.call(fullscreenRoot)).catch(onRequestFailure)}catch(e){onRequestFailure()}
 }
 function onFullscreenChange(){
  const active=fullscreenElement();
  if(active===fullscreenRoot&&fullscreenPending){
   fullscreenPending=false;fullscreenOwned=true;
   if(focused){restoreReadingAnchor(transitionAnchor);transitionAnchor=null}
   else leaveNativeFullscreen();
  }else if(fullscreenOwned&&active!==fullscreenRoot){
   fullscreenOwned=false;fullscreenPending=false;
   // Native Esc / OS Back exits both fullscreen and focus mode.
   if(focused){const anchor=captureReadingAnchor();++focusGeneration;clearImmersionNotice();updateFocus(false,anchor)}
   else restoreReadingAnchor(transitionAnchor);
   transitionAnchor=null;
   const menu=document.querySelector('.reader-dock-settings'),wasMenuOpen=menu?.open;if(wasMenuOpen)menu.open=false;
   if(wasMenuOpen||immersiveExit===document.activeElement||!document.activeElement||document.activeElement===document.body)document.querySelector('.reader-dock-settings summary')?.focus({preventScroll:true});
  }
 }
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.defaultPrevented&&focused&&!fullscreenOwned&&!fullscreenPending&&!document.querySelector('.reader-dock-settings')?.open&&!event.target?.isContentEditable&&!/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName||'')){event.preventDefault();exitFocus();document.querySelector('.reader-dock-settings summary')?.focus({preventScroll:true})}});
 document.addEventListener('fullscreenchange',onFullscreenChange);
 document.addEventListener('webkitfullscreenchange',onFullscreenChange);
 applyFocus();focus.addEventListener('click',()=>{if(focused)exitFocus();else enterFocus()});
 immersiveExit.addEventListener('click',()=>{exitFocus();document.querySelector('.reader-dock-settings summary')?.focus({preventScroll:true})});


 const searchLink=document.createElement('a');searchLink.href='../../search/';searchLink.className='moonlit-search-link';searchLink.textContent='⌕ 搜尋全站創作';searchLink.setAttribute('aria-label','搜尋小說、章節、攝影及札記');const readerNav=document.querySelector('nav')||document.querySelector('header');readerNav?.append(searchLink);

 if(bookId==='fushengsuiyue'){
  for(const [next,old] of [['chapter','miaoshu-reading-chapter'],['font-size','miaoshu-reader-font-size'],['bookmarks','miaoshu-saved-chapters']]){
   if(get(next)===null){try{const value=localStorage.getItem(old);if(value!==null)set(next,value)}catch(e){}}
  }
 }
 const box=document.getElementById('continue-reading'),label=document.getElementById('continue-label'),resume=document.getElementById('continue-link');
 const valid=id=>chapters.find(chapter=>chapter.id===id);
 set('chapter-titles',JSON.stringify(Object.fromEntries(chapters.map(chapter=>[chapter.id,chapter.querySelector('h2')?.textContent||'章節']))));
 function show(id){const chapter=valid(id);if(!chapter||!box)return;label.textContent='上次讀到'+bookTitle+'：'+chapter.querySelector('h2').textContent;resume.href='#'+id;box.classList.add('is-visible')}
 show(get('chapter'));
  const progress=document.getElementById('progress');
  if(progress){progress.style.width='100%';progress.style.transformOrigin='left center';progress.style.transform='scaleX(0)'}
  let scrollRange=0,rangeObserver=null;
  const measureScrollRange=()=>{const doc=document.documentElement;scrollRange=Math.max(0,doc.scrollHeight-doc.clientHeight);if(progress){const ratio=scrollRange?Math.max(0,Math.min(1,scrollY/scrollRange)):0;progress.style.transform='scaleX('+ratio+')'}};
  measureScrollRange();
  if('ResizeObserver'in window){rangeObserver=new ResizeObserver(measureScrollRange);rangeObserver.observe(document.documentElement);rangeObserver.observe(document.body)}
  addEventListener('resize',measureScrollRange,{passive:true});
  const progressConsumers=new Set();window.__moonlitReaderProgress={subscribe(fn){if(typeof fn==='function'){progressConsumers.add(fn);fn(getRatio())}return()=>progressConsumers.delete(fn)}};
  const getRatio=()=>scrollRange?Math.max(0,Math.min(1,scrollY/scrollRange)):0;
  let accessibleProgress=-1;
  function syncAccessibleProgress(ratio=getRatio()){
   const percent=document.querySelector('.moonlit-reader-dock .reading-percent');if(!percent)return;
   const value=Math.round(ratio*100);if(value===accessibleProgress)return;accessibleProgress=value;
   percent.setAttribute('role','progressbar');percent.setAttribute('aria-label','閱讀進度');percent.setAttribute('aria-valuemin','0');percent.setAttribute('aria-valuemax','100');percent.setAttribute('aria-valuenow',String(value));percent.setAttribute('aria-valuetext','閱讀進度 '+value+'%');
  }
  function syncQuickReaderControls(){syncQuickFocus();syncFontControls();syncAccessibleProgress();}
  let queued=false,last='',lastConsumerAt=0,consumerTimer=0,pendingRatio=0;
  function rememberChapter(id){
   if(id===last)return;
   last=id;set('chapter',id);set('last-read-at',String(Date.now()));show(id);
  }
  function notifyProgressConsumers(ratio){
   pendingRatio=ratio;
   const now=performance.now(),remaining=100-(now-lastConsumerAt);
   if(remaining<=0){
    clearTimeout(consumerTimer);consumerTimer=0;lastConsumerAt=now;
    progressConsumers.forEach(fn=>fn(ratio));
   }else if(!consumerTimer){
    consumerTimer=setTimeout(()=>{consumerTimer=0;lastConsumerAt=performance.now();progressConsumers.forEach(fn=>fn(pendingRatio))},remaining);
   }
  }
  function chapterAtReadingLine(threshold=innerHeight*.55){
   if(visibleChapter)return visibleChapter;
   let low=0,high=chapters.length-1,current=null;
   while(low<=high){
    const middle=(low+high)>>1,chapter=chapters[middle];
    if(chapter.getBoundingClientRect().top<threshold){current=chapter;low=middle+1}
    else high=middle-1;
   }
   return current;
  }
  function onScroll(){
   if(queued)return;queued=true;
   requestAnimationFrame(()=>{
    queued=false;
    const ratio=getRatio(),current=chapterAtReadingLine();
    if(progress)progress.style.transform='scaleX('+ratio+')';
    notifyProgressConsumers(ratio);
    syncAccessibleProgress(ratio);
    if(current)rememberChapter(current.id);
   });
  }
 addEventListener('scroll',onScroll,{passive:true});
 if(location.hash.startsWith('#chapter-'))show(location.hash.slice(1));
 const root=document.documentElement;
 let size=Math.max(16,Math.min(24,Number(get('font-size'))||18));
 function syncSize(){size=Math.max(16,Math.min(24,parseFloat(root.style.getPropertyValue('--reader-size'))||size))}
 const fontSmaller=document.getElementById('font-smaller'),fontLarger=document.getElementById('font-larger'),fontReset=document.getElementById('font-reset');
 function syncFontControls(){
  size=Math.max(16,Math.min(24,parseFloat(root.style.getPropertyValue('--reader-size'))||size));
  const atMinimum=focused?focusAdjust<=-6:size<=16,atMaximum=focused?focusAdjust>=12:size>=24,atDefault=focused?focusAdjust===0:size===18;
  const setState=(button,disabled,label)=>{if(!button)return;button.disabled=disabled;button.setAttribute('aria-disabled',String(disabled));button.setAttribute('aria-label',label);button.title=disabled?label:''};
  setState(fontSmaller,atMinimum,atMinimum?'縮小字級（已達最小 16 像素）':'縮小內文字級');
  setState(fontLarger,atMaximum,atMaximum?'放大字級（已達最大 24 像素）':'放大內文字級');
  setState(fontReset,atDefault,atDefault?'還原字級（目前為預設 18 像素）':'還原內文字級至 18 像素');
  setState(document.querySelector('.moonlit-reader-dock [data-act="smaller"]'),atMinimum,atMinimum?(focused?'縮小文字（已達最小字級）':'縮小文字（已達最小 16 像素）'):'縮小文字');
  setState(document.querySelector('.moonlit-reader-dock [data-act="larger"]'),atMaximum,atMaximum?(focused?'放大文字（已達最大字級）':'放大文字（已達最大 24 像素）'):'放大文字');
 }
 window.__moonlitSyncFontControls=syncFontControls;
 function applySize(){root.style.setProperty('--reader-size',size+'px');set('font-size',String(size));syncFontControls()}
 applySize();
 new MutationObserver(syncFontControls).observe(root,{attributes:true,attributeFilter:['style']});
 // Essential actions are ready with reader.js, never gated by the idle bundle.
 const dock=document.createElement('div');
 dock.className='moonlit-reader-dock';
 dock.setAttribute('role','group');dock.setAttribute('aria-label','快速閱讀工具');
 dock.classList.add('reader-dock-v2');
 dock.innerHTML=`<button type="button" data-act="prev" aria-label="上一章" title="上一章（[）">‹</button><button type="button" data-act="toc">目錄</button><details class="reader-dock-settings"><summary>閱讀設定</summary><div class="reader-dock-menu"><button type="button" data-act="smaller" aria-label="縮小文字">A−</button><button type="button" data-act="larger" aria-label="放大文字">A＋</button><button type="button" data-act="reset">還原字級</button><button type="button" data-act="spacing">切換行距</button><button type="button" data-act="focus" aria-label="切換專注閱讀">◐</button><button type="button" data-act="shelf">我的書籤</button><button type="button" data-act="audio">有聲閱讀</button></div></details><button type="button" data-act="next" aria-label="下一章" title="下一章（]）">›</button><span class="reading-percent" aria-live="off">0%</span>`;
 const dockSettings=dock.querySelector('details');
 function dockJump(target,control){if(!target)return;if(focused)exitFocus(false);dockSettings.open=false;target.scrollIntoView({block:'start'});if(!control)target.setAttribute('tabindex','-1');(control||target).focus({preventScroll:true});}
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&dockSettings.open){event.preventDefault();dockSettings.open=false;dockSettings.querySelector('summary').focus();}});
 document.addEventListener('pointerdown',event=>{if(dockSettings.open&&!dock.contains(event.target))dockSettings.open=false;});
 document.body.append(dock);
 const prev=dock.querySelector('[data-act="prev"]'),next=dock.querySelector('[data-act="next"]');
 const pct=dock.querySelector('.reading-percent');
 let currentIndex=-1,dimTimer;
 function syncDockNavigation(chapter){
  const index=chapterIndexes.get(chapter||chapterAtReadingLine(innerHeight*.38))??0;
  if(currentIndex===index)return;
  currentIndex=index;prev.disabled=index===0;next.disabled=index>=chapters.length-1;
 }
 function navigateDock(delta){
  syncDockNavigation();
  const chapter=chapters[currentIndex+delta];
  if(!chapter)return;
  if(location.hash!=='#'+chapter.id)history.pushState(null,'','#'+chapter.id);
  jumpToTarget(chapter);
 }
 dock.addEventListener('click',event=>{
  switch(event.target.closest('button')?.dataset.act){
   case 'prev':navigateDock(-1);break;
   case 'next':navigateDock(1);break;
   case 'smaller':if(focused)changeFocusFont(-2);else{syncSize();size=Math.max(16,size-1);applySize()}break;
   case 'larger':if(focused)changeFocusFont(2);else{syncSize();size=Math.min(24,size+1);applySize()}break;
   case 'focus':focus.click();break;
   case 'reset':if(focused)changeFocusFont(0,true);else{size=18;applySize()}break;
   case 'spacing':spacing.click();break;
   case 'toc':{const toc=document.getElementById('toc');if(!toc)break;if(focused)exitFocus(false);dockSettings.open=false;if(location.hash!=='#toc')history.pushState(null,'','#toc');jumpToTarget(toc);break;}
   case 'shelf':dockJump(document.querySelector('.reader-shelf')||document.getElementById('reading-list-title'));break;
   case 'audio':{const player=document.getElementById('audiobook-player')||document.getElementById('audiobook-launcher');dockJump(player,player?.querySelector('#audio-play,.audiobook-launch-button'));break;}
  }
 });
 document.addEventListener('keydown',event=>{
  const target=event.target;
  if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||target?.isContentEditable||
    /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target?.tagName||'')||target?.closest?.('a,[role=button]')||!getSelection()?.isCollapsed)return;
  const action=event.key==='['?prev:event.key===']'?next:null;
  if(action&&!action.disabled){event.preventDefault();action.click()}
 });
 window.__moonlitReaderProgress.subscribe(ratio=>{
  const value=Math.round(ratio*100)+'%';
  if(pct.textContent!==value)pct.textContent=value;
  syncDockNavigation();
  document.body.classList.add('moonlit-ui-dim');
  clearTimeout(dimTimer);dimTimer=setTimeout(()=>document.body.classList.remove('moonlit-ui-dim'),1500);
 });
 syncQuickReaderControls();
 document.getElementById('font-smaller')?.addEventListener('click',()=>{if(focused)changeFocusFont(-2);else{syncSize();size=Math.max(16,size-1);applySize()}});
 document.getElementById('font-larger')?.addEventListener('click',()=>{if(focused)changeFocusFont(2);else{syncSize();size=Math.min(24,size+1);applySize()}});
 document.getElementById('font-reset')?.addEventListener('click',()=>{if(focused)changeFocusFont(0,true);else{size=18;applySize()}});
 /* Mobile quick access to the permanent audiobook player. */
 const audioQuick=document.createElement('button');audioQuick.type='button';audioQuick.className='reader-audio-quick';audioQuick.textContent='🎧';audioQuick.setAttribute('aria-label','開啟有聲閱讀');audioQuick.addEventListener('click',()=>{const player=document.getElementById('audiobook-player')||document.getElementById('audiobook-launcher');player?.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>document.getElementById('audio-play')?.focus(),350)});document.body.append(audioQuick);

 const input=document.getElementById('chapter-search'),status=document.getElementById('chapter-search-status');
 const links=[...document.querySelectorAll('#toc .toc a[href^="#chapter-"]')];
 const normalizeSearch=text=>String(text||'').toLocaleLowerCase('zh-Hant').replace(/台/g,'臺');
 let chapterIndex;
 const clearSearch=document.createElement('button');clearSearch.type='button';clearSearch.textContent='清除章節搜尋';clearSearch.hidden=true;clearSearch.style.cssText='min-height:44px;padding:8px 12px;margin:8px 0;font:inherit;cursor:pointer';input?.after(clearSearch);
 function filterChapters(){
  const term=normalizeSearch(input.value.trim());let count=0;
  if(term&&!chapterIndex)chapterIndex=links.map(link=>({link,text:normalizeSearch(link.textContent+' '+(valid(link.getAttribute('href').slice(1))?.querySelector('.chapter-body')?.textContent||''))}));
  if(term)chapterIndex.forEach(({link,text})=>{const match=text.includes(term);link.hidden=!match;if(match)count++});else links.forEach(link=>link.hidden=false);
  clearSearch.hidden=!term;if(status)status.textContent=term?count+' 個符合的章節'+(!count?'，可縮短關鍵字或清除搜尋。':''):'';
 }
 function resetChapterSearch(){
  input.value='';filterChapters();input.focus({preventScroll:true});
 }
 input?.addEventListener('input',filterChapters);
 clearSearch.addEventListener('click',resetChapterSearch);
 input?.addEventListener('keydown',event=>{
  if(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||!input.value.trim())return;
  if(event.key==='Escape'){
   event.preventDefault();resetChapterSearch();
  }
  if(event.key==='Enter'){
   const result=links.find(link=>!link.hidden);
   if(result){event.preventDefault();result.click()}
  }
 });
 const shelf=document.getElementById('saved-chapters');
 const bookmarks=()=>{
  try{return JSON.parse(get('bookmarks')||'[]').filter(valid)}catch(e){return []}
 };
 function renderShelf(){
  if(!shelf)return;
  const saved=bookmarks();shelf.replaceChildren();
  if(!saved.length){const li=document.createElement('li');li.className='empty-shelf';li.textContent='還沒有收藏章節。閱讀時點選「收藏本章」即可加入。';shelf.append(li)}
  saved.forEach(id=>{const li=document.createElement('li'),a=document.createElement('a');a.href='#'+id;a.textContent=valid(id).querySelector('h2').textContent;li.append(a);shelf.append(li)});
  chapters.forEach(chapter=>{const button=chapter.querySelector('.chapter-bookmark');if(button){const active=saved.includes(chapter.id),title=chapter.querySelector('h2')?.textContent||'本章';button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?'取消收藏本章：'+title:'收藏本章：'+title);button.textContent=active?'▣ 已收藏':'▢ 收藏本章'}});
 }
 chapters.forEach(chapter=>{
  const title=chapter.querySelector('h2')?.textContent||'章節';
  const tools=document.createElement('div');tools.className='chapter-tools';
  const share=document.createElement('button');share.type='button';share.textContent='分享本章 ↗';
  const url=location.origin+location.pathname+'#'+chapter.id;
  share.addEventListener('click',async()=>{share.disabled=true;share.setAttribute('aria-busy','true');feedback.textContent='正在開啟分享…';try{if(navigator.share){await navigator.share({title:bookTitle+'・'+title,url});feedback.textContent='分享視窗已關閉。'}else if(navigator.clipboard){await navigator.clipboard.writeText(url);feedback.textContent='章節連結已複製。'}else feedback.textContent='請使用瀏覽器分享功能，或複製網址：'+url}catch(e){feedback.textContent=e.name==='AbortError'?'已取消分享。':'分享未完成，可再試一次，或使用下方 LINE 連結。'}finally{share.disabled=false;share.removeAttribute('aria-busy')}});
  const line=document.createElement('a');line.href='https://social-plugins.line.me/lineit/share?url='+encodeURIComponent(url);line.target='_blank';line.rel='noopener noreferrer';line.textContent='分享到 LINE ↗';
  const quote=document.createElement('button');quote.type='button';quote.textContent='分享選取文字';
  const feedback=document.createElement('p');feedback.className='chapter-share-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
  quote.addEventListener('click',async()=>{
   const selection=getSelection(),text=selection?.toString().trim(),range=selection?.rangeCount?selection.getRangeAt(0):null;
   if(!text||!range||!chapter.contains(range.commonAncestorContainer)){feedback.textContent='請先在本章選取想分享的文字。';return}
   const excerpt=text.slice(0,160)+(text.length>160?'…':'');
   try{if(navigator.share){await navigator.share({title:bookTitle+'・'+title,text:'「'+excerpt+'」',url});feedback.textContent='已開啟分享選單。'}else if(navigator.clipboard){await navigator.clipboard.writeText('「'+excerpt+'」\n'+bookTitle+'・'+title+'\n'+url);feedback.textContent='摘錄與章節連結已複製。'}else feedback.textContent='請使用瀏覽器的分享功能。'}catch(e){if(e.name!=='AbortError')feedback.textContent='分享未完成，請再試一次。'}
  });
  const discuss=document.createElement('a');discuss.href='../../index.html#community';discuss.textContent='讀後留言 ↗';
  tools.append(share,line,quote,discuss);chapter.querySelector('.chapter-body')?.after(tools);tools.after(feedback);
  const bookmark=document.createElement('button');bookmark.type='button';bookmark.className='chapter-bookmark';bookmark.setAttribute('aria-label','收藏或取消收藏'+title);
  bookmark.addEventListener('click',()=>{const saved=bookmarks(),next=saved.includes(chapter.id)?saved.filter(id=>id!==chapter.id):[chapter.id,...saved];if(set('bookmarks',JSON.stringify(next)))renderShelf();else bookmark.textContent='無法儲存，請檢查瀏覽器設定'});
  feedback.after(bookmark);
 });
 renderShelf();
 try {
  const endpoint='https://miaoshu-comments.vetjeremy.chatgpt.site/api/likes';
  let visitorId;
  try{visitorId=localStorage.getItem('miaoshu-anonymous-visitor')}catch(e){}
  if(!visitorId||!/^[0-9a-f-]{36}$/i.test(visitorId)){visitorId=(crypto.randomUUID?crypto.randomUUID():"10000000-1000-4000-8000-100000000000".replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16)));try{localStorage.setItem('miaoshu-anonymous-visitor',visitorId)}catch(e){}}
  // Keep the original keys for 《浮生歲月》 so existing likes are preserved.
  // Other books use book-scoped keys to avoid sharing counts across novels.
  const likeKey=chapter=>bookId==='fushengsuiyue'?chapter.id:bookId+'-'+chapter.id;
  const buttons=new Map(),counts={},liked=new Set(),touched=new Set();
  function render(key){const button=buttons.get(key);if(!button)return;const active=liked.has(key),title=button.dataset.chapterTitle||'本章';button.disabled=false;button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',(active?'取消喜歡本章：':'喜歡本章：')+title);button.textContent=(active?'♥ 已喜歡本章':'♡ 喜歡本章')+' · '+Number(counts[key]||0)}
  chapters.forEach(chapter=>{
   const button=document.createElement('button');button.type='button';button.className='chapter-like';button.disabled=false;button.textContent='♡ 喜歡本章';button.dataset.chapterTitle=chapter.querySelector('h2')?.textContent||'本章';button.setAttribute('aria-label','喜歡本章：'+button.dataset.chapterTitle);
   const key=likeKey(chapter);
   chapter.querySelector('.chapter-bookmark').after(button);buttons.set(key,button);
   button.addEventListener('click',async()=>{
    button.disabled=true;button.setAttribute('aria-busy','true');button.textContent='正在儲存喜歡…';touched.add(key);
    try{const data=await requestLikes(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,visitorId,liked:!liked.has(key)})});counts[key]=data.count;if(data.liked)liked.add(key);else liked.delete(key);render(key)}
    catch(e){button.textContent='♡ 連線失敗，點此重試'}finally{button.disabled=false;button.removeAttribute('aria-busy')}
   });
  });
  requestLikes(endpoint+'?visitorId='+encodeURIComponent(visitorId),{cache:'no-store'}).then(data=>{for(const [key,count] of Object.entries(data.counts||{}))if(!touched.has(key))counts[key]=count;(data.liked||[]).forEach(key=>{if(!touched.has(key))liked.add(key)});for(const key of buttons.keys())if(!touched.has(key))render(key)}).catch(()=>{for(const [key,button] of buttons)if(!touched.has(key)){button.disabled=false;button.textContent='♡ 喜歡本章（點此重試）'}});
  } catch(e) { console.warn('Moonlit chapter likes unavailable; reader continues.',e); }
 // Audiobook is initialized by reader-audio-fallback.js as the single audio core.
 // Mobile/reader quick access to the single audiobook core.
 const readerControls=document.querySelector('.reader-controls');
 if(readerControls&&!readerControls.querySelector('.reader-audio-shortcut')){
  const audioShortcut=document.createElement('button');audioShortcut.type='button';audioShortcut.className='reader-audio-shortcut';audioShortcut.setAttribute('aria-label','開啟有聲閱讀');audioShortcut.textContent='🎧 朗讀';
  audioShortcut.addEventListener('click',()=>{const player=document.getElementById('audiobook-player')||document.getElementById('audiobook-launcher');if(player){player.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>player.querySelector('#audio-play,.audiobook-launch-button')?.focus(),350)}});
  readerControls.append(audioShortcut);
 }

 /* Keyboard shortcuts mirror the visible reader controls and leave text inputs untouched. */
 const readerControlsGroup=document.querySelector('.reader-controls');
 if(readerControlsGroup){readerControlsGroup.setAttribute('role','group');readerControlsGroup.setAttribute('aria-label','閱讀控制');}
 const smallerButton=document.getElementById('font-smaller');
 const largerButton=document.getElementById('font-larger');
 const resetButton=document.getElementById('font-reset');
 smallerButton?.setAttribute('aria-keyshortcuts','-');
 largerButton?.setAttribute('aria-keyshortcuts','+');
 resetButton?.setAttribute('aria-keyshortcuts','0');
 focus.setAttribute('aria-keyshortcuts','F Escape');
 const keyboardHint=document.createElement('span');
 keyboardHint.className='reader-keyboard-hint';
 const hasAudioKeys=Boolean(window.speechSynthesis&&typeof window.SpeechSynthesisUtterance==='function');
 keyboardHint.textContent='快捷鍵：＋／−字級、0 還原、F 專注、Esc 離開、P/N 章節'+(hasAudioKeys?'、J/K/L/S 朗讀':'');
 keyboardHint.setAttribute('aria-label','鍵盤快捷鍵：加號放大字級、減號縮小字級、0 還原字級、F 切換專注閱讀、Escape 離開專注閱讀、P 上一章、N 下一章'+(hasAudioKeys?'、J 上一段、K 播放或暫停、L 下一段、S 停止朗讀':''));
 readerControlsGroup?.append(keyboardHint);
 chapters.forEach(chapter=>chapter.querySelectorAll('.chapter-nav a[href^="#chapter-"]').forEach(link=>{if(link.textContent.includes('上一章'))link.setAttribute('aria-keyshortcuts','P');else if(link.textContent.includes('下一章'))link.setAttribute('aria-keyshortcuts','N')}));
 document.addEventListener('keydown',event=>{
  const target=event.target;
  if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||event.isComposing||event.keyCode===229||target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target?.tagName||'')||target?.closest?.('a,[role="button"],[contenteditable="true"]'))return;
  const key=event.key.toLowerCase();
  if(key==='p'||key==='n'){
   const current=chapterAtReadingLine();
   const link=[...(current?.querySelectorAll('.chapter-nav a[href^="#chapter-"]')||[])].find(anchor=>key==='p'?anchor.textContent.includes('上一章'):anchor.textContent.includes('下一章'));
   if(link){event.preventDefault();link.click()}
   return;
  }
  let button=null;
  if(event.key==='+'||event.key==='=')button=largerButton;
  else if(event.key==='-')button=smallerButton;
  else if(event.key==='0')button=resetButton;
  else if(key==='f')button=focus;
  else if(event.key==='Escape'&&document.body.classList.contains('moonlit-focus-mode'))button=focus;
  if(button&&!button.disabled){event.preventDefault();button.click()}
 });

})();

/* Reading atmosphere is shared across books and remembered on this device. */
(()=>{
 if(!document.body.dataset.bookId)return;
 const key='miaoshu-reading-theme',root=document.documentElement;
 const controls=document.querySelector('.reader-controls');if(!controls)return;
 const group=document.createElement('div');group.className='reading-theme';group.setAttribute('role','group');group.setAttribute('aria-label','閱讀配色');
 group.innerHTML='<span>閱讀配色</span><button type="button" data-reading-mode="moon" aria-pressed="true">☾ 月光</button><button type="button" data-reading-mode="paper" aria-pressed="false">☀ 紙頁</button>';
 controls.append(group);
 function apply(theme,persist){
  const mode=theme==='paper'?'paper':'moon';root.dataset.readingTheme=mode;
  group.querySelectorAll('button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.readingMode===mode)));
  let themeMeta=document.querySelector('meta[name="theme-color"]');
  if(!themeMeta){themeMeta=document.createElement('meta');themeMeta.name='theme-color';document.head.append(themeMeta)}
  themeMeta.content=mode==='paper'?'#eee8dc':'#071521';
  if(persist){try{localStorage.setItem(key,mode)}catch(e){}}
 }
 let saved;try{saved=localStorage.getItem(key)}catch(e){}apply(saved,false);
 group.addEventListener('click',event=>{const button=event.target.closest('button[data-reading-mode]');if(button)apply(button.dataset.readingMode,true)});
 addEventListener('storage',event=>{if(event.key===key)apply(event.newValue,false)});
})();

/* Moon-phase reading progress and a quiet cross-work doorway. */
(()=>{const chapters=[...document.querySelectorAll(".chapter[id]")];if(!chapters.length)return;const host=document.querySelector(".reader-controls")||document.querySelector(".book-directory");if(host){const phase=document.createElement("span");phase.className="moon-phase-progress";phase.setAttribute("aria-label","閱讀進度月相");phase.innerHTML="<span>○</span><span>◔</span><span>◑</span><span>◕</span><span>●</span>";host.append(phase);const update=ratio=>{const lit=Math.ceil(ratio*5);phase.querySelectorAll("span").forEach((x,i)=>x.classList.toggle("is-lit",i<lit));phase.title="閱讀進度 "+Math.round(ratio*100)+"%"};window.__moonlitReaderProgress?.subscribe(update)}const last=chapters[chapters.length-1];const x=document.createElement("aside");x.className="reader-crosslink";x.innerHTML="如果你還不想離開這個夜晚，<a href=\"../../gallery/\">去攝影館看一束光</a>，或 <a href=\"../../search/\">沿著一個意象繼續探索</a>。";last.insertAdjacentElement("afterend",x)})();

})();
