(() => {
'use strict';
document.querySelectorAll('p.source').forEach(el=>el.remove());
if('serviceWorker' in navigator){
 navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.type==='moonlit:comic-update')location.reload()});
 const scope='/miaoshu.github.io/';
 navigator.serviceWorker.register(scope+'sw.js',{scope,updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{});
}
const $ = id => document.getElementById(id);
const book=$('book'), select=$('chapters'), immersiveSelect=$('immersive-chapters'), zoom=$('zoom'), zoomImage=$('zoom-image');
const wide=matchMedia('(min-width: 900px)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
const key=document.body.dataset.comicKey||'moonlit-tingquan-comic-v1';
const expectedPages=Number(document.body.dataset.comicPages)||39;
const mode=$('mode');
const turnDuration=mode?240:420;
let animationTimer;
let pages=[], page=0, single=false, lastSwipe=0, immersive=false;
const read=(k)=>{try{return localStorage.getItem(k)}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem(k,String(v))}catch{}};
const playbackHost=$('prev')?.parentElement;
let autoplayTimer=null,autoplayOn=false,loopOn=read(key+'-loop')!=='false';
let interval=Number(read(key+'-interval'))||12;
const intervalOptions=[8,12,20,30];
const playback=document.createElement('div');playback.className='playback-controls';playback.setAttribute('role','group');playback.setAttribute('aria-label','自動翻頁設定');
const autoplayButton=document.createElement('button');autoplayButton.type='button';autoplayButton.id='autoplay';autoplayButton.setAttribute('aria-pressed','false');
const loopButton=document.createElement('button');loopButton.type='button';loopButton.id='loop';loopButton.setAttribute('aria-label','循環播放');loopButton.setAttribute('aria-pressed',String(loopOn));
const intervalSelect=document.createElement('select');intervalSelect.id='playback-interval';intervalSelect.setAttribute('aria-label','自動翻頁間隔');
intervalOptions.forEach(seconds=>{const option=document.createElement('option');option.value=String(seconds);option.textContent='每頁 '+seconds+' 秒';intervalSelect.append(option)});
if(!intervalOptions.includes(interval))interval=12;
intervalSelect.value=String(interval);
function updatePlaybackControls(){
 autoplayButton.textContent=autoplayOn?'⏸ 暫停播放':'▶ 自動播放';
 autoplayButton.setAttribute('aria-label',autoplayOn?'暫停自動翻頁':'開始自動翻頁');
 autoplayButton.setAttribute('aria-pressed',String(autoplayOn));
 loopButton.textContent='循環：'+(loopOn?'開':'關');
 loopButton.setAttribute('aria-pressed',String(loopOn));
 intervalSelect.value=String(interval);
}
function scheduleAutoplay(){
 clearTimeout(autoplayTimer);
 if(!autoplayOn||!pages.length)return;
 const visibleImages=[...book.querySelectorAll('.sheet img')];
 if(visibleImages.some(image=>!image.classList.contains('loaded')))return;
 autoplayTimer=setTimeout(()=>{
  if(page+count()>=pages.length){
   if(loopOn)go(0,1);
   else{setAutoplay(false);$('status').textContent='已到最後一頁，自動播放已停止。';return}
  }else turn(1);
 },interval*1000);
}
function setAutoplay(enabled){
 autoplayOn=enabled;clearTimeout(autoplayTimer);autoplayTimer=null;
 updatePlaybackControls();
 if(enabled){$('status').textContent='目前頁面載入完成後開始自動翻頁，每頁 '+interval+' 秒。';scheduleAutoplay()}
}
autoplayButton.onclick=()=>setAutoplay(!autoplayOn);
loopButton.onclick=()=>{loopOn=!loopOn;save(key+'-loop',loopOn);updatePlaybackControls()};
intervalSelect.onchange=()=>{interval=Number(intervalSelect.value)||12;save(key+'-interval',interval);if(autoplayOn)scheduleAutoplay()};
playback.append(autoplayButton,loopButton,intervalSelect);playbackHost?.append(playback);
updatePlaybackControls();
function measureControls(){
 if(!immersive||!playbackHost)return;
 const height=Math.ceil(playbackHost.getBoundingClientRect().height);
 document.body.style.setProperty('--comic-controls-height',height+'px');
}
if(typeof ResizeObserver==='function'&&playbackHost){
 new ResizeObserver(measureControls).observe(playbackHost);
}
window.addEventListener('resize',measureControls);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&autoplayOn)setAutoplay(false)});

single=read(key+'-single')==='true';
const spread=()=>mode&&wide.matches&&!single&&!immersive;
const count=()=>spread()?2:1;
const copyPage=$('copy-page'),pageSeek=$('page-seek');
let copyFeedbackTimer;
if(copyPage)copyPage.onclick=async()=>{
 const url=new URL(location.href);
 url.hash='page-'+(page+1);
 try {
  await navigator.clipboard.writeText(url.href);
  clearTimeout(copyFeedbackTimer);
  copyPage.textContent='已複製本頁';
  copyFeedbackTimer=setTimeout(()=>{copyPage.textContent='複製本頁連結'},2000);
 } catch {
  window.prompt('請手動複製本頁連結',url.href);
 }
};
function setHash(){history.replaceState(null,'','#page-'+(page+1))}
function setImmersive(enabled){
 immersive=enabled;document.body.classList.toggle('immersive',enabled);
 $('immersive-bar').hidden=!enabled;$('expand').setAttribute('aria-pressed',String(enabled));
 save(key+'-immersive',enabled);
 if(pages.length)render();
 if(enabled)measureControls();
 if(enabled)$('collapse').focus({preventScroll:true});else $('expand').focus({preventScroll:true});
}
$('expand').onclick=()=>{
 setImmersive(true);
 // CSS viewport mode also works on iPhone browsers without Fullscreen API.
 if(document.documentElement.requestFullscreen&&!document.fullscreenElement){
  try{const request=document.documentElement.requestFullscreen();if(request?.catch)request.catch(()=>{})}catch{}
 }
};
function collapse(){
 setImmersive(false);
 if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{});
}
$('collapse').onclick=collapse;
$('immersive-zoom').onclick=()=>{if(pages.length)openZoom(page)};
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&immersive)setImmersive(false)});

function updatePageButtons(prev,next,atStart,atEnd){
 const focused=document.activeElement;
 prev.disabled=atStart;
 next.disabled=atEnd;
 if(focused===prev&&atStart&&!atEnd)next.focus({preventScroll:true});
 if(focused===next&&atEnd&&!atStart)prev.focus({preventScroll:true});
}
let zoomIndex, zoomStart;
function showZoomPage(index){
 if(index<0||index>=pages.length)return;
 zoomIndex=index;
 const entry=pages[index];
 zoomImage.style.setProperty('--original-width',entry.width?entry.width+'px':'1500px');
 zoomImage.referrerPolicy='no-referrer';
 zoomImage.src=entry.imageUrl;
 zoomImage.alt=entry.title;
 $('zoom-title').textContent=entry.title;
 $('zoom-counter').textContent=(index+1)+' / '+pages.length;
 updatePageButtons($('zoom-prev'),$('zoom-next'),index===0,index===pages.length-1);
 $('zoom-scroll').scrollTo(0,0);
}
function openZoom(index){
 if(autoplayOn)setAutoplay(false);
 zoomStart=index;
 zoomImage.classList.remove('actual');
 $('zoom-size').textContent='原尺寸細讀';
 showZoomPage(index);
 zoom.showModal();
 $('zoom-close').focus({preventScroll:true});
}
const warmedPages = new Set();
function warmNextSpread() {
 if (navigator.connection?.saveData || /^(slow-)?2g$/.test(navigator.connection?.effectiveType || '')) return;
 const visible = book.querySelectorAll('.sheet');
 if ([...visible].some(sheet => !sheet.querySelector('img.loaded'))) return;
 for (const next of pages.slice(page + count(), page + 2 * count())) {
  if (warmedPages.has(next.imageUrl)) continue;
  warmedPages.add(next.imageUrl);
  const image = new Image();
  image.referrerPolicy = 'no-referrer';
  image.fetchPriority = 'low';
  image.onerror = () => warmedPages.delete(next.imageUrl);
  image.src = next.imageUrl;
 }
}
function makeSheet(index){
 const p=pages[index], sheet=document.createElement('section');sheet.className='sheet';sheet.setAttribute('aria-label',p.title);
 const button=document.createElement('button');button.type='button';button.className='page-button';if(p.width&&p.height)button.style.setProperty('--page-ratio',p.width+' / '+p.height);button.setAttribute('aria-label','放大閱讀：'+p.title);
 const img=new Image();img.alt=p.title+'｜漫畫第 '+(index+1)+' 頁';img.decoding='async';img.referrerPolicy='no-referrer';img.fetchPriority='high';
 const placeholder=document.createElement('span');placeholder.className='placeholder';placeholder.textContent='正在載入第 '+(index+1)+' 頁…';
 img.onload=()=>{img.classList.add('loaded');button.setAttribute('aria-busy','false');if(sheet.isConnected){warmNextSpread();scheduleAutoplay()}};
 img.onerror=()=>{
  if(sheet.isConnected&&autoplayOn){setAutoplay(false);$('status').textContent='漫畫頁面載入失敗，自動翻頁已停止。重新載入圖片後可再播放。'}
  button.remove();const error=document.createElement('div');error.className='error';
  const text=document.createElement('p');text.textContent='這一頁暫時無法載入。';
  const retry=document.createElement('button');retry.type='button';retry.textContent='重新載入';retry.onclick=()=>{
   const replacement=makeSheet(index);
   sheet.replaceWith(replacement);
   replacement.querySelector('.page-button').focus({preventScroll:true});
  };
  error.append(text,retry);sheet.prepend(error);
 };
 button.setAttribute('aria-busy','true');button.append(img,placeholder);button.onclick=()=>{if(Date.now()-lastSwipe>450)openZoom(index)};
 const folio=document.createElement('p');folio.className='folio';folio.textContent=p.title+'　·　'+(index+1);
 sheet.append(button,folio);img.src=p.imageUrl;return sheet;
}
function render(direction=0){
 clearTimeout(animationTimer);
 const old=book.querySelector('.sheet'+(direction>0&&spread()?':nth-child(2)':'')+' img.loaded');
 const leaf=old&&direction&&!reduced.matches?document.createElement('div'):null;
 if(leaf){leaf.className='turn-leaf '+(direction>0?'turn-forward':'turn-backward');leaf.setAttribute('aria-hidden','true');leaf.append(old.cloneNode());}
 book.replaceChildren();book.classList.toggle('double',spread()&&page+1<pages.length);
 book.append(makeSheet(page));if(spread()&&page+1<pages.length)book.append(makeSheet(page+1));
 if(leaf){book.append(leaf);animationTimer=setTimeout(()=>leaf.remove(),turnDuration)}
 book.setAttribute('aria-busy','false');select.value=String(page);if(immersiveSelect)immersiveSelect.value=String(page);
 $('counter').textContent=(spread()&&page+1<pages.length?(page+1)+'–'+(page+2):page+1)+' / '+pages.length;
 if(pageSeek){pageSeek.value=String(page);pageSeek.setAttribute('aria-valuetext','第 '+(page+1)+' 頁，共 '+pages.length+' 頁：'+pages[page].title);}
 $('status').textContent=pages[page].title+(spread()&&page+1<pages.length?' ／ '+pages[page+1].title:'');
 updatePageButtons($('prev'),$('next'),page===0,page+count()>=pages.length);
 $('prev').textContent=spread()?'← 上一跨頁':'← 上一頁';$('next').textContent=spread()?'下一跨頁 →':'下一頁 →';
 if(mode){mode.textContent=single?'雙頁閱讀':'單頁閱讀';mode.setAttribute('aria-pressed',String(single));mode.hidden=!wide.matches}
 $('progress').style.width=(Math.min(page+count(),pages.length)/pages.length*100)+'%';
 $('finish').hidden=page+count()<pages.length;
 save(key,page);setHash();
 scheduleAutoplay();
}
function go(next,direction=0){if(!pages.length)return;page=Math.max(0,Math.min(pages.length-1,next));render(direction)}
function turn(direction){const n=page+direction*count();if(direction>0&&n>=pages.length||direction<0&&page===0)return;go(n,direction)}
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
$('first').onclick=()=>go(0);select.onchange=()=>go(Number(select.value));
 if(pageSeek){pageSeek.oninput=()=>{const index=Number(pageSeek.value),entry=pages[index];if(entry)pageSeek.setAttribute('aria-valuetext','第 '+(index+1)+' 頁，共 '+pages.length+' 頁：'+entry.title)};pageSeek.onchange=()=>go(Number(pageSeek.value));}
if(immersiveSelect)immersiveSelect.onchange=()=>go(Number(immersiveSelect.value));
if(mode)mode.onclick=()=>{single=!single;save(key+'-single',single);go(page)};
wide.addEventListener('change',()=>{if(pages.length)render()});
$('zoom-close').onclick=()=>zoom.close();
$('zoom-size').onclick=()=>{const actual=zoomImage.classList.toggle('actual');$('zoom-size').textContent=actual?'適合螢幕':'原尺寸細讀';$('zoom-scroll').scrollTo(0,0)};
$('zoom-prev').onclick=()=>showZoomPage(zoomIndex-1);
$('zoom-next').onclick=()=>showZoomPage(zoomIndex+1);
zoom.addEventListener('keydown',event=>{
 if(zoomImage.classList.contains('actual')||event.altKey||event.ctrlKey||event.metaKey)return;
 if(event.key==='Home'||event.key==='End'){
  event.preventDefault();
  showZoomPage(event.key==='Home'?0:pages.length-1);
 }else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
  event.preventDefault();
  showZoomPage(zoomIndex+(event.key==='ArrowLeft'?-1:1));
 }
});
zoom.addEventListener('close',()=>{
 zoomImage.removeAttribute('src');
 if(zoomIndex===zoomStart)return;
 go(zoomIndex);
 const target=immersive?$('immersive-zoom'):book.querySelector('.page-button');
 target?.focus({preventScroll:true});
});
function bindTouchTurn(surface,onTurn,canTurn=()=>true){
 let touch=null;
 surface.addEventListener('touchstart',event=>{
  touch=event.touches.length===1&&canTurn()?event.touches[0]:null;
 },{passive:true});
 surface.addEventListener('touchmove',event=>{
  if(event.touches.length!==1)touch=null;
 },{passive:true});
 surface.addEventListener('touchend',event=>{
  const start=touch;
  touch=null;
  if(!start||event.touches.length||!canTurn())return;
  const end=Array.from(event.changedTouches).find(point=>point.identifier===start.identifier);
  if(!end)return;
  const dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)onTurn(dx<0?1:-1);
 },{passive:true});
 surface.addEventListener('touchcancel',()=>{touch=null},{passive:true});
}
bindTouchTurn(book,direction=>{lastSwipe=Date.now();turn(direction)});
bindTouchTurn($('zoom-scroll'),direction=>showZoomPage(zoomIndex+direction),
 ()=>zoom.open&&!zoomImage.classList.contains('actual'));
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&immersive&&!zoom.open){collapse();return}
 if(!pages.length||zoom.open||event.defaultPrevented||event.altKey||event.ctrlKey||
    event.metaKey||event.shiftKey||event.target.closest?.('select,input,textarea,[contenteditable]')||
    (event.target.closest?.('button')&&!event.target.closest('.page-button,#prev,#next')))return;
 const focusedPage=event.target.closest?.('.page-button');
 if(event.key==='Home'||event.key==='End'){
  event.preventDefault();
  go(event.key==='Home'?0:pages.length-1);
 }else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
  event.preventDefault();
  turn(event.key==='ArrowLeft'?-1:1);
 }
 if(focusedPage&&!focusedPage.isConnected)book.querySelector('.page-button')?.focus({preventScroll:true});
});
let loadingCatalog=false;
function loadCatalog(){
 if(loadingCatalog)return;loadingCatalog=true;book.setAttribute('aria-busy','true');$('status').textContent='正在載入漫畫目錄…';
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
 fetch('pages.json',{cache:'no-cache',signal:controller.signal}).then(r=>{if(!r.ok)throw Error('目錄載入失敗');return r.json()}).then(data=>{
 if(!Array.isArray(data.pages)||data.pages.length!==expectedPages)throw Error('目錄不完整');
 pages=data.pages;select.replaceChildren();pages.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=String(i+1).padStart(2,'0')+' · '+p.title;select.append(o)});if(immersiveSelect)immersiveSelect.replaceChildren(...[...select.options].map(option=>option.cloneNode(true)));
 select.disabled=false;if(immersiveSelect)immersiveSelect.disabled=false;if(copyPage)copyPage.disabled=false;if(pageSeek){pageSeek.max=String(pages.length-1);pageSeek.disabled=false;}
 const hash=location.hash.match(/^#page-(\d+)$/);const saved=hash?Number(hash[1])-1:Number(read(key)||0);go(Number.isInteger(saved)?saved:0);$('expand').disabled=false;
 const preferred=read(key+'-immersive');if(preferred==='true'||(preferred===null&&!wide.matches))setImmersive(true);
}).catch(()=>{
 book.replaceChildren();$('status').textContent='漫畫目錄暫時無法載入，請點擊重試。';
 const retry=document.createElement('button');retry.type='button';retry.textContent='重新載入漫畫目錄';retry.className='catalog-retry';retry.onclick=()=>{retry.disabled=true;retry.textContent='正在重新載入…';loadCatalog()};book.append(retry);
 }).finally(()=>{clearTimeout(timer);loadingCatalog=false;book.setAttribute('aria-busy','false')});
}
loadCatalog();
})();
