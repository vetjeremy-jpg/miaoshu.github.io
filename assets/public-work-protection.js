/* Public display only. Not an access-control or screenshot-prevention system. */
(() => {
  'use strict';
  const script = document.currentScript;
  if (!script) return;
  const mode = script.dataset.protection || '';
  const rights = script.dataset.rights || '';
  const brand = '喵叔 · Moonlit Stories';
  const scope = {
    gallery: '.gallery-page .gallery figure img,.gallery-page .series-card img,.photo-viewer .photo-viewer-image',
    home: '.photo-viewer .photo-viewer-image,main figure img[data-full-src],main figure img[data-external-photo]',
    travel_home: 'figure.cover-photo > img',
    journal: 'article figure img,article .hero img',
    travel: 'article figure img',
  }[mode] || '';
  const originals = {
    novel: '.chapter-body',
    home: '.featured-copy > p:not(.reading-commitment),.editorial-transition',
    travel_home: '.hero-copy > p',
    security: '.hero .lead',
    journal: '.prose > p,.prose > blockquote',
    travel: 'article > p,article > header > p',
    workshop: '.week-body > p,.week-summary,.course-feature > p,.week-intro > p',
  }[mode] || '';
  const exceptions = 'a,button,input,textarea,select,[contenteditable=true],.sources,.source,.route,.box,.week-practice,.chapter-tools,[data-allow-copy]';
  const safeTarget = n => n?.nodeType === 1 ? n : n?.parentElement;
  const within = (n,q) => q && safeTarget(n)?.closest(q);
  const protectedText = n => !within(n,exceptions) && within(n,originals);
  const protectedImage = n => within(n,'[data-moonlit-work-image]') || (mode === 'comic' && within(n,'#art img'));
  const cancel = e => { if (e.cancelable) e.preventDefault(); };
  const selected = () => {
    const s = document.getSelection();
    if(!s || s.isCollapsed || !s.rangeCount) return false;
    const a=protectedText(s.anchorNode),b=protectedText(s.focusNode);
    return !!(a || b);
  };
  document.addEventListener('contextmenu',e=>{if(protectedImage(e.target)||protectedText(e.target))cancel(e)},true);
  document.addEventListener('dragstart',e=>{if(protectedImage(e.target)||protectedText(e.target))cancel(e)},true);
  document.addEventListener('copy',e=>{if(protectedText(e.target)||selected())cancel(e)},true);
  document.addEventListener('cut',e=>{if(protectedText(e.target)||selected())cancel(e)},true);
  document.addEventListener('selectstart',e=>{
    const p=protectedText(e.target);
    if(p && !p.closest('[data-moonlit-excerpt]'))cancel(e);
  },true);
  function markText(){
    if(originals)document.querySelectorAll(originals).forEach(n=>{
      if(!n.closest(exceptions))n.dataset.moonlitWorkText='';
    });
  }
  // Allow the existing short excerpt-sharing interaction, not unrestricted clipboard copying.
  if (mode==='novel') document.addEventListener('click',e=>{
    const b=safeTarget(e.target)?.closest('button');
    if(!b || !/分享選取文字|分享已選文字/.test(b.textContent))return;
    const c=b.closest('.chapter');
    const body=c?.querySelector('.chapter-body');
    if(!body)return;
    const s=document.getSelection();
    if(s?.toString().trim() && c.contains(s.anchorNode) && c.contains(s.focusNode)){
      setTimeout(()=>{delete body.dataset.moonlitExcerpt;b.textContent='分享選取文字';document.getSelection()?.removeAllRanges()},0);
      return;
    }
    if(!body.hasAttribute('data-moonlit-excerpt')){
      e.stopImmediatePropagation();cancel(e);
      document.querySelectorAll('[data-moonlit-excerpt]').forEach(n=>delete n.dataset.moonlitExcerpt);
      document.querySelectorAll('.chapter-tools button').forEach(n=>{if(n.textContent==='分享已選文字')n.textContent='分享選取文字'});
      body.dataset.moonlitExcerpt='';b.textContent='分享已選文字';
      const feedback=c.querySelector('.chapter-share-feedback');
      if(feedback) feedback.textContent='已開啟短摘錄模式：先選取想分享的文字，再按「分享已選文字」。';
    }
  },true);
  const mounted=new WeakMap();
  const queue=new Set();
  let raf=0;
  function render(){
    raf=0;
    for(const img of queue){
      const m=mounted.get(img);if(!m||!img.isConnected){m?.label.remove();continue}
      const box=img.getBoundingClientRect(),host=m.parent.getBoundingClientRect();
      if(img.hidden||!img.complete||!img.naturalWidth||box.width<90||box.height<55){m.label.hidden=true;continue}
      const cs=getComputedStyle(img);let w=box.width,h=box.height;
      if(cs.objectFit==='contain'||cs.objectFit==='scale-down'){
        const ratio=img.naturalWidth/img.naturalHeight;
        w=Math.min(box.width,box.height*ratio);h=Math.min(box.height,box.width/ratio);
      }
      m.label.hidden=false;
      const x=box.left-host.left+m.parent.scrollLeft+(box.width+w)/2;
      const y=box.top-host.top+m.parent.scrollTop+(box.height+h)/2;
      m.label.style.left=Math.max(0,x-8)+'px';
      m.label.style.top=Math.max(0,y-8)+'px';
      m.label.style.fontSize=Math.max(9,Math.min(13,w*.027))+'px';
    }queue.clear();
  }
  const schedule=img=>{queue.add(img);if(!raf)raf=requestAnimationFrame(render)};
  const ro=window.ResizeObserver ? new ResizeObserver(entries=>entries.forEach(e=>schedule(e.target))) : null;
  function markImg(img){
    if(mounted.has(img))return;
    if(mode==='travel'){
      const caption=img.closest('figure')?.querySelector('figcaption')?.textContent||'';
      if(!/AI\s*意象|原創/.test(caption))return;
    }
    if(mode==='journal'&&img.closest('figure')?.querySelector('figcaption')?.textContent?.match(/來源[:：]|攝影[:：](?!\s*喵叔)/))return;
    const parent=img.parentElement;if(!parent)return;
    img.dataset.moonlitWorkImage='';img.draggable=false;
    if(getComputedStyle(parent).position==='static')parent.classList.add('moonlit-work-image-host');
    const label=document.createElement('span');label.className='moonlit-work-watermark';label.hidden=true;label.textContent=brand;label.setAttribute('aria-hidden','true');
    parent.append(label);mounted.set(img,{parent,label});
    img.addEventListener('load',()=>schedule(img));img.addEventListener('error',()=>{label.hidden=true});ro?.observe(img);schedule(img);
  }
  const scan = () => {markText();if(scope)document.querySelectorAll(scope).forEach(markImg);ensureNotice()};
  let pending=false;
  const scanLater=()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;scan()})}};
  function ensureNotice(){
    if(!rights || document.querySelector('[data-moonlit-rights-notice]'))return;
    const foot=Array.from(document.querySelectorAll('footer')).find(f=>!f.closest('dialog,article,#art')&&!f.closest('[data-game-ui]'));
    const where=foot || (['travel','journal','workshop','travel_home','security','notice'].includes(mode)?document.querySelector('main'):null);
    if(where){const p=document.createElement('small');p.dataset.moonlitRightsNotice='';p.append('本站原創作品依法保留權利。',document.createTextNode(' '));const a=document.createElement('a');a.href=rights;a.textContent='著作權與使用說明';p.append(a);where.append(p);}
  }
  function init(){
    scan();
    // Ignore unrelated animated or navigation DOM updates. Only rescan when a
    // protected work or the rights-notice container actually changes.
    const observedSelector=[scope,originals].filter(Boolean).join(',');
    const relevant=n=>n.nodeType===1&&!n.matches('.moonlit-work-watermark,[data-moonlit-rights-notice]')&&(
      (observedSelector&&(n.matches(observedSelector)||n.querySelector(observedSelector)))||
      (rights&&(n.matches('footer')||n.querySelector('footer'))));
    if(scope||originals||rights)new MutationObserver(mutations=>{
      const noticeMissing=rights&&!document.querySelector('[data-moonlit-rights-notice]');
      if(mutations.some(m=>(noticeMissing&&m.target.nodeType===1&&!!m.target.closest('footer,main'))||
        Array.from(m.addedNodes).some(relevant)))scanLater();
    }).observe(document.body,{childList:true,subtree:true});
    window.addEventListener('resize',()=>{if(scope)document.querySelectorAll(scope).forEach(schedule)},{passive:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
