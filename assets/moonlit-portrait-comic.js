(()=>{'use strict';
const $=id=>document.getElementById(id);
const art=$('art'),shelf=$('shelf'),seq=$('seq'),counter=$('counter'),prev=$('prev'),next=$('next');
const title=document.body.dataset.title, key=document.body.dataset.key, split=document.body.dataset.split==='1', count=Number(document.body.dataset.count);
let items=[],page=0,pending=null,loadId=0,gesture=null,ignoreClick=false;
const read=()=>{try{return Number(localStorage.getItem(key)||0)}catch{return 0}};
function cancel(){if(pending){clearTimeout(pending.timer);pending=null}}
function back(){cancel();location.assign(shelf.href)}
function status(message,retry){
  const el=document.createElement('div');el.className='message';const p=document.createElement('p');p.textContent=message;el.append(p);
  if(retry){const b=document.createElement('button');b.textContent='重新載入';b.onclick=retry;el.append(b)}
  art.replaceChildren(el);
}
function render(i){
  if(!items.length)return;cancel();
  page=Math.max(0,Math.min(items.length-1,i));const data=items[page], revision=++loadId;
  const img=new Image();img.alt=title+'・'+data.title+(data.side?'・'+(data.side==='left'?'左半':'右半'):'');img.draggable=false;img.referrerPolicy='no-referrer';img.decoding='async';img.className='page-art';
  const wrapper=split?document.createElement('div'):img;if(split){wrapper.className='crop';wrapper.dataset.side=data.side;wrapper.append(img)}
  status('正在載入漫畫…');
  img.onload=()=>{if(revision!==loadId)return;const naturalWidth=img.naturalWidth/(split?2:1);wrapper.style.setProperty('--native-width',naturalWidth+'px');if(split)wrapper.style.setProperty('--page-ratio',naturalWidth+' / '+img.naturalHeight);art.replaceChildren(wrapper);art.scrollTop=0;};
  img.onerror=()=>{if(revision===loadId)status('這一頁暫時無法載入。',()=>render(page))};
  img.src=data.url;
  seq.value=String(data.chapter);$('copy').textContent='複製連結';
  counter.textContent=(page+1)+' / '+items.length+' · '+data.title;
  prev.disabled=page===0;next.disabled=page===items.length-1;
  try{localStorage.setItem(key,String(data.chapter));localStorage.setItem(key+'-portrait-page',String(page))}catch{}
  const hash='#page-'+(data.chapter+1);
  if(location.hash!==hash)history.replaceState(history.state,'',hash);
}
function turn(dx){if((dx<0&&page>0)||(dx>0&&page+1<items.length))render(page+dx)}
prev.onclick=()=>{turn(-1);if(prev.disabled)next.focus({preventScroll:true})};next.onclick=()=>{turn(1);if(next.disabled)prev.focus({preventScroll:true})};seq.onchange=()=>render(Number(seq.value)*(split?2:1));
document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target===seq)return;
 if(e.key==='Escape'){e.preventDefault();back()}
 else if(['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home')render(0);else if(e.key==='End')render(items.length-1);else turn(e.key==='ArrowRight'?1:-1)}
});
// A deliberate drag or vertical scroll is not a page-turn tap.
art.addEventListener('pointerdown',e=>{gesture={x:e.clientX,y:e.clientY,scroll:art.scrollTop};ignoreClick=false;});
art.addEventListener('pointermove',e=>{if(gesture&&Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>12){ignoreClick=true;cancel()}});
art.addEventListener('pointercancel',()=>{gesture=null;ignoreClick=true;cancel()});
art.addEventListener('pointerup',()=>{if(gesture&&Math.abs(art.scrollTop-gesture.scroll)>5){ignoreClick=true;cancel()}gesture=null});
art.addEventListener('scroll',()=>{if(gesture){ignoreClick=true;cancel()}},{passive:true});
art.addEventListener('click',e=>{
 if(ignoreClick){ignoreClick=false;return}
 if(!items.length||e.detail===0||e.target.closest('button,.message'))return;
 if(pending){back();return}
 const bounds=art.getBoundingClientRect(),dir=e.clientX<(bounds.left+bounds.width/2)?-1:1;
 pending={timer:setTimeout(()=>{pending=null;turn(dir)},300)};
});
new ResizeObserver(()=>art.style.setProperty('--art-height',art.clientHeight+'px')).observe(art);
const landscape=matchMedia('(orientation:landscape)');const resetPortrait=e=>{if(!e.matches){art.scrollTop=0;cancel()}};if(landscape.addEventListener)landscape.addEventListener('change',resetPortrait);else landscape.addListener(resetPortrait);
$('copy').onclick=async()=>{
 let message='本頁連結已複製';
 try{await navigator.clipboard.writeText(location.href)}
 catch{message='無法自動複製，請從網址列複製本頁連結'}
 $('copy').textContent=message==='本頁連結已複製'?'已複製':'未複製';
 $('copy').setAttribute('aria-live','polite');
 $('copy').setAttribute('title',message);
};
function load(){
 status('正在載入章節…');const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),9000);
 fetch('pages.json',{signal:ctl.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(({pages})=>{
   if(!Array.isArray(pages)||pages.length!==count)throw Error();
   const options=[], result=[];
   pages.forEach((p,i)=>{const url=new URL(p.imageUrl,location.href);if(url.protocol!=='https:')throw Error();options.push(new Option(p.title,String(i)));for(const side of split?['left','right']:[null])result.push({chapter:i,title:p.title,url:url.href,side})});
   items=result;seq.replaceChildren(...options);seq.disabled=false;$('copy').disabled=false;
   const match=location.hash.match(/^#page-(\d+)$/);const index=match?Number(match[1])-1:read();
   let saved=NaN;if(!match)try{const raw=localStorage.getItem(key+'-portrait-page');if(raw!==null)saved=Number(raw)}catch{}
   render(Number.isSafeInteger(saved)?saved:(Number.isSafeInteger(index)?index:0)*(split?2:1));
 }).catch(()=>status('章節目錄暫時無法載入。',load)).finally(()=>clearTimeout(timeout));
}
window.addEventListener('hashchange',()=>{const m=location.hash.match(/^#page-(\d+)$/);if(m)render((Number(m[1])-1)*(split?2:1))});
load();
})();
