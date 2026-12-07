/* Moonlit reader refinement — reader-only progressive enhancement. */
(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s), safeGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}},safeSet=(k,v)=>{try{localStorage.setItem(k,v);return true}catch(e){return false}};
/* Reader focus + exact-line moonlight bookmarks. */
if(document.body.dataset.bookId){
 const id=document.body.dataset.bookId;
 const focus=[...document.querySelectorAll('.moonlit-reader-comfort button')].find(button=>/專注閱讀|退出專注閱讀/.test(button.textContent));
 if(focus)focus.classList.add('moonlit-focus-toggle');
 const key='moonlit-lines-'+id,detailKey='moonlit-bookmark-details';let saved=[];try{saved=JSON.parse(safeGet(key)||'[]');if(!Array.isArray(saved))saved=[]}catch(e){saved=[]}
 let notice,timer;const announce=text=>{if(!notice){notice=document.createElement('div');notice.setAttribute('role','status');notice.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(190px + env(safe-area-inset-bottom));z-index:4000;max-width:540px;margin:auto;padding:12px 16px;background:#dec99f;color:#101a22;font:14px/1.6 sans-serif;pointer-events:none;border-radius:8px';document.body.append(notice)}clearTimeout(timer);notice.hidden=false;notice.textContent=text;timer=setTimeout(()=>notice.hidden=true,3500)};
 const refreshLines=()=>{try{saved=JSON.parse(safeGet(key)||'[]')}catch{saved=[]}if(!Array.isArray(saved))saved=[];document.querySelectorAll('[data-moonlit-line]').forEach(p=>{const active=saved.includes(p.dataset.moonlitLine);p.classList.toggle('moonlit-saved-line',active);p.querySelector('.moonlit-line-save')?.setAttribute('aria-label',active?'取消收藏這一段':'收藏這一段')})};
 addEventListener('pageshow',refreshLines);addEventListener('storage',e=>{if(e.key===null||e.key===key||e.key===detailKey)refreshLines()});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshLines()});
 const bookTitle=(document.querySelector('h1')?.textContent||document.title.split('｜')[0]||'Moonlit Stories').trim();
 const chapterNodes=[...document.querySelectorAll('.chapter[id]')];
 const paragraphCounts=new Map();
 const paragraphOffset=chapter=>{let offset=0;for(const current of chapterNodes){if(current===chapter)return offset;let count=paragraphCounts.get(current);if(count===undefined){count=current.querySelectorAll('.chapter-body p').length;paragraphCounts.set(current,count)}offset+=count}return offset};
 const sceneBreakPattern=/^(?:[＊*]\s*){1,3}$/;
 const decorateChapter=chapter=>{
  const offset=paragraphOffset(chapter),paragraphs=[...chapter.querySelectorAll('.chapter-body p')];
  paragraphCounts.set(chapter,paragraphs.length);
  paragraphs.forEach((p,i)=>{
   const chapterId=chapter.id||p.closest('.chapter')?.id||'chapter',pid=chapterId+'-p'+(offset+i+1);
   p.id=p.id||pid;
   if(sceneBreakPattern.test(p.textContent.trim())){p.classList.add('moonlit-scene-break');p.setAttribute('role','separator');p.setAttribute('aria-label','場景轉換');p.replaceChildren();Object.assign(p.style,{width:'4rem',height:'0',border:'0',borderTop:'1px solid currentColor',margin:'2.5em auto',padding:'0',textIndent:'0',opacity:'.45'})}
   if(p.dataset.moonlitLine||p.classList.contains('moonlit-scene-break'))return;
   p.dataset.moonlitLine=pid;
   if(saved.includes(pid))p.classList.add('moonlit-saved-line');
   const b=document.createElement('button');b.type='button';b.className='moonlit-line-save';b.title='把月光留在這一句';b.setAttribute('aria-label',saved.includes(pid)?'取消收藏這一段':'收藏這一段');b.textContent='☾';p.prepend(b);
   b.addEventListener('click',()=>{let arr=[],details=[];try{arr=JSON.parse(safeGet(key)||'[]')}catch(e){};try{details=JSON.parse(safeGet(detailKey)||'[]')}catch(e){};arr=Array.isArray(arr)?arr:[];details=Array.isArray(details)?details:[];const exists=arr.includes(pid);if(exists){arr=arr.filter(x=>x!==pid);details=details.filter(x=>!(x.bookId===id&&x.pid===pid))}else{arr.push(pid);const quote=p.cloneNode(true);quote.querySelector('.moonlit-line-save')?.remove();details=details.filter(x=>!(x.bookId===id&&x.pid===pid));details.push({bookId:id,pid,title:bookTitle,text:(quote.textContent||'').trim().slice(0,180),url:location.pathname+'#'+p.id,savedAt:Date.now()})}const before=safeGet(key);if(!safeSet(key,JSON.stringify(arr))){announce('無法儲存收藏，請檢查瀏覽器儲存設定後重試。');return}if(!safeSet(detailKey,JSON.stringify(details.slice(-30)))){try{if(before===null)localStorage.removeItem(key);else localStorage.setItem(key,before)}catch{}announce('無法儲存收藏，請稍後重試。');return}saved=arr;announce(exists?'已取消收藏這一段。':'已收藏這一段，可在「我的月光」查看。');p.classList.toggle('moonlit-saved-line',!exists);b.setAttribute('aria-label',!exists?'取消收藏這一段':'收藏這一段')});
  })
 };
 if(/-p\d+$/.test(location.hash)){
  const id=location.hash.slice(1),chapter=chapterNodes.find(item=>id.startsWith(item.id+'-p'));
  if(chapter)decorateChapter(chapter);
  const target=document.getElementById(id);if(target)window.__moonlitNavigateChapter?.(target)
 }
 // Assign stable global paragraph IDs, while creating controls only near the reader.
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){decorateChapter(entry.target);observer.unobserve(entry.target)}}},{rootMargin:'800px 0px'});chapterNodes.forEach(chapter=>observer.observe(chapter))}else chapterNodes.forEach(decorateChapter);
 if(!$('.moonlit-bookmarks-link')){const shelf=document.createElement('a');shelf.className='moonlit-bookmarks-link';shelf.href='../../bookmarks/';shelf.textContent='☾ 我的月光';shelf.setAttribute('aria-label','查看所有月光書籤');document.body.append(shelf)}
 const last=[...document.querySelectorAll('.chapter[id]')].at(-1);if(last&&!$('.moonlit-path')){const path=document.createElement('aside');path.className='moonlit-path';path.innerHTML='<small>FOLLOW THE MOONLIGHT</small><h2>如果你還不想離開今晚……</h2><p><a href="../../gallery/">去攝影館看一束光</a>　·　<a href="../../search/">沿著一個意象繼續探索</a>　·　<a href="../../index.html#book">回到小說書房</a></p>';last.insertAdjacentElement('afterend',path)}
}



/* Reader-only cross-curation and quick dock. */
const d=document,b=d.body,bookId=b.dataset.bookId;
if(bookId){
 const map={fushengsuiyue:["歲月之後，看一束城市的光","../../gallery/#taipei-night"],wuxiyue:["從舊宅的月色，走進攝影館","../../gallery/"],"jiankangjie-tingquanyin":["離開刀兵，去看雪庭裡的一柄劍","../../gallery/#snow-sword"],"hiiro-setsugetsusho":["從文字的雪，走向影像的雪","../../gallery/#snow-sword"],"fengmen-yetan":["夜譚之後，沿著夜色繼續走","../../gallery/#taipei-night"]};
 if(map[bookId]&&!$('.moonlit-crosscuration')){const last=[...d.querySelectorAll(".chapter[id]")].pop();if(last){const x=d.createElement("aside");x.className="moonlit-crosscuration";x.innerHTML='<small>WORDS × PHOTOGRAPHY / 文字 × 攝影</small><strong>'+map[bookId][0]+'</strong><a href="'+map[bookId][1]+'">看相關攝影作品 →</a>';last.insertAdjacentElement("afterend",x)}}
 if(!$(".moonlit-reader-dock")){const dock=d.createElement("div");dock.className="moonlit-reader-dock";dock.setAttribute("role","group");dock.setAttribute("aria-label","快速閱讀工具");dock.innerHTML='<button type="button" data-act="prev" aria-label="上一章" title="上一章（[）" aria-keyshortcuts="[">‹</button><button type="button" data-act="smaller" aria-label="縮小文字" title="縮小文字">A−</button><button type="button" data-act="larger" aria-label="放大文字" title="放大文字">A+</button><button type="button" data-act="focus" aria-label="切換專注閱讀" title="切換專注閱讀（F）" aria-keyshortcuts="F">◐</button><button type="button" data-act="next" aria-label="下一章" title="下一章（]）" aria-keyshortcuts="]">›</button><span class="reading-percent" aria-live="off">0%</span>';d.body.append(dock);let size=Number(getComputedStyle(d.documentElement).getPropertyValue("--reader-size").replace("px",""))||18;const chapters=[...d.querySelectorAll(".chapter[id]")];let activeIndex=0;const prev=dock.querySelector('[data-act="prev"]'),next=dock.querySelector('[data-act="next"]');const updateNav=()=>{let current=0;for(let i=0;i<chapters.length;i++){const chapter=chapters[i];if(chapter.hidden)continue;if(chapter.getBoundingClientRect().top<=innerHeight*.38)current=i;else break}activeIndex=current;prev.disabled=current<=0;next.disabled=current>=chapters.length-1};const navigate=delta=>{updateNav();const chapter=chapters[activeIndex+delta];const link=chapter?.querySelector('.chapter-nav a[href^="#chapter-"]');if(link)link.click()};prev.addEventListener("click",()=>navigate(-1));next.addEventListener("click",()=>navigate(1));const saveSize=()=>{d.documentElement.style.setProperty("--reader-size",size+"px");try{localStorage.setItem("miaoshu-"+bookId+"-font-size",size)}catch{}};dock.addEventListener("click",e=>{const a=e.target.closest("button")?.dataset.act;if(a==="smaller"||a==="larger"){size=Number(getComputedStyle(d.documentElement).getPropertyValue("--reader-size").replace("px",""))||size;size=Math.max(16,Math.min(24,size+(a==="larger"?1:-1)));saveSize()}if(a==="focus")d.querySelector(".moonlit-focus-toggle")?.click()});const pct=dock.querySelector(".reading-percent");let timer;const update=ratio=>{pct.textContent=Math.round(ratio*100)+"%";updateNav();b.classList.add("moonlit-ui-dim");clearTimeout(timer);timer=setTimeout(()=>b.classList.remove("moonlit-ui-dim"),1500)};document.addEventListener("keydown",event=>{const target=event.target;if(event.defaultPrevented||event.altKey||event.ctrlKey||event.metaKey||target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(target?.tagName||"")||target?.closest?.("a,[role=button]")||!getSelection()?.isCollapsed)return;const action=event.key==="["?prev:event.key==="]"?next:null;if(action&&!action.disabled){event.preventDefault();action.click()}});window.__moonlitReaderProgress?.subscribe(update)}
}

})();
