/* Moonlit shared runtime ownership:
   - cross-page navigation / Safari lifecycle
   - page-specific enhancement loading
   - app metadata fallback
   - scoped service-worker registration
   Keep homepage-only UI and reader feature logic in their dedicated modules. */
(()=>{const d=document,body=d.body;d.documentElement.classList.add("moonlit-enter");requestAnimationFrame(()=>{d.documentElement.classList.add("moonlit-ready");d.documentElement.classList.remove("moonlit-enter")});
/* Keep native navigation immediate; fading before dispatch adds latency and
   leaves the current page blank while the next document is downloading. */
const isStandalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;const syncDisplayMode=()=>{d.documentElement.dataset.displayMode=isStandalone()?"standalone":"browser"};syncDisplayMode();addEventListener("pageshow",e=>{syncDisplayMode();if(e.persisted){body.style.opacity="";d.documentElement.classList.add("moonlit-ready");d.documentElement.classList.remove("moonlit-enter")}});
const hour=new Date().getHours(),phase=hour>=18&&hour<23?"evening":hour>=23||hour<5?"late":hour>=5&&hour<7?"dawn":"day";body.dataset.moonPhase=phase;
/* Homepage night label injection removed: the permanent hero-side-caption in index.html is the single moonlight caption. */
const isHome=location.pathname==="/miaoshu.github.io/"||location.pathname==="/miaoshu.github.io/index.html";
/* Homepage below-fold orchestration is owned by moonlit-home-loader.js. Keep this shared runtime free of duplicate homepage loaders. */
if(location.pathname.includes("/gallery/")){const loadGallery=()=>{if(d.querySelector("script[data-moonlit-gallery-content]"))return;const s=d.createElement("script");s.src="/miaoshu.github.io/assets/moonlit-gallery-content.js?v=20261121-album-layout";s.dataset.moonlitGalleryContent="";d.head.append(s)};"requestIdleCallback"in window?requestIdleCallback(loadGallery,{timeout:1200}):setTimeout(loadGallery,0)}
})();

/* Moonlit footer: load the full enhancement only near the page end. */
(()=>{const d=document,f=d.querySelector("body > footer");if(!f||f.classList.contains("moonlit-site-footer"))return;const load=()=>{if(d.querySelector("script[data-moonlit-footer]"))return;const s=d.createElement("script");s.src="/miaoshu.github.io/assets/moonlit-footer.js?v=20261002-split1";s.dataset.moonlitFooter="";d.head.append(s)};if("IntersectionObserver"in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();load()}},{rootMargin:"600px 0px"});io.observe(f)}else load()})();

/* Moonlit 2026 refinement loader: load only the page-specific enhancement bundle. */
(()=>{if(window.__moonlitRefinementLoaded)return;
 const path=location.pathname,isHome=/\/miaoshu\.github\.io\/?$/.test(path)||/\/miaoshu\.github\.io\/index\.html$/.test(path),isReader=!!document.body.dataset.bookId;
 if(!isHome&&!isReader)return;
 window.__moonlitRefinementLoaded=true;
 const own=document.currentScript?.src||[...document.scripts].map(s=>s.src).find(src=>/\/assets\/moonlit-v2\.js/.test(src));
 if(!own)return;
 const base=new URL("./",own);
 const load=()=>{if(!document.querySelector('link[data-moonlit-refinement]')){const l=document.createElement("link");l.rel="stylesheet";l.href=new URL(isReader?"moonlit-refinement-reader.css?v=20261003-reader-layout1":"moonlit-refinement.css?v=20261004-comfort2",base);l.dataset.moonlitRefinement="";document.head.append(l)}if(!document.querySelector("script[data-moonlit-refinement]")){const s=document.createElement("script");s.src=new URL(isReader?"moonlit-refinement-reader.js?v=20261205-reader-controls1":"moonlit-refinement-home.js?v=20261101-current1",base);s.dataset.moonlitRefinement="";s.defer=true;document.head.append(s)}};
 const schedule=()=>{"requestIdleCallback"in window?requestIdleCallback(load,{timeout:1200}):setTimeout(load,0)};
 const scheduleHomeTouch=()=>{const anchor=document.querySelector("#continue-reading")||document.querySelector("#book");if(anchor&&"IntersectionObserver"in window){const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();load()}},{rootMargin:"900px 0px"});io.observe(anchor)}else schedule()};
 const start=()=>{if(isHome&&!matchMedia("(hover:hover) and (pointer:fine)").matches)scheduleHomeTouch();else schedule()};
 if(document.readyState==="loading")addEventListener("DOMContentLoaded",start,{once:true});else start();
})();

/* Moonlit app metadata fallback: homepage is complete; other pages fill only missing metadata. */
(()=>{try{
 const path=location.pathname;if(path==="/miaoshu.github.io/"||path==="/miaoshu.github.io/index.html")return;
 const meta=(name,content)=>{let m=document.querySelector('meta[name="'+name+'"]');if(!m){m=document.createElement("meta");m.name=name;m.content=content;document.head.append(m)}};
 meta("application-name","喵叔 Moonlit Stories");
 meta("apple-mobile-web-app-title","喵叔 Moonlit");
 meta("apple-mobile-web-app-capable","yes");
 meta("apple-mobile-web-app-status-bar-style","black-translucent");
 meta("theme-color","#071521");
}catch(e){}})();


/* Navigation lifecycle: initialize mobile scroll position and current section together. */
(()=>{try{
 const reset=()=>{if(!matchMedia("(max-width:700px)").matches)return;document.querySelectorAll(".navlinks,.top nav").forEach(n=>{n.scrollLeft=0})};
 const sync=()=>{const nav=document.querySelector(".navlinks,.top nav");if(!nav)return;const home=nav.querySelector('a[href="./"],a[href="../"],a[href="/miaoshu.github.io/"]'),book=[...nav.querySelectorAll("a")].find(a=>a.textContent.trim()==="小說");if(location.hash==="#book"&&book){home?.removeAttribute("aria-current");book.setAttribute("aria-current","page")}else if(location.pathname.endsWith("/miaoshu.github.io/")||location.pathname.endsWith("/miaoshu.github.io/index.html")){book?.removeAttribute("aria-current");home?.setAttribute("aria-current","page")}};
 const init=()=>{reset();sync()};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();addEventListener("pageshow",reset);addEventListener("hashchange",sync);
}catch(e){}})();


/* PWA shell: keep iOS Home Screen navigation inside the Moonlit scope. */
if('serviceWorker' in navigator){let swReg,lastSWCheck=0;const checkSW=()=>{const now=Date.now();if(swReg&&now-lastSWCheck>300000){lastSWCheck=now;swReg.update().catch(()=>{})}};addEventListener('load',()=>navigator.serviceWorker.register('/miaoshu.github.io/sw.js',{scope:'/miaoshu.github.io/'}).then(reg=>{swReg=reg;lastSWCheck=Date.now()}).catch(()=>{}),{once:true});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkSW()});addEventListener('pageshow',checkSW);}

/* Native links respond immediately; warm intended destinations without intercepting navigation. */
(()=>{
 const root='/miaoshu.github.io/';let status,timer,warmTimer,warmKey;
 const internal=target=>{const a=target?.closest?.('a[href]');if(!a||a.target||a.hasAttribute('download'))return;let u;try{u=new URL(a.href,location.href)}catch{return}if(u.origin!==location.origin||!u.pathname.startsWith(root)||!(/\/$|\.html$/.test(u.pathname))||u.pathname===location.pathname)return;return {a,u}};
 // Warm only a deliberate hover/focus, not the same touch that navigates.
 const cancelWarm=()=>{clearTimeout(warmTimer);warmKey=null};
 const warm=e=>{
  if(e.type==='pointerover'&&e.pointerType==='touch')return;
  const link=internal(e.target);
  if(!link||(e.type==='focusin'&&!link.a.matches(':focus-visible')))return;
  if(warmKey===link.u.href)return;
  cancelWarm();warmKey=link.u.href;
  warmTimer=setTimeout(()=>{
   navigator.serviceWorker?.controller?.postMessage({type:'moonlit:prefetch',url:link.u.href});
  },110);
 };
 document.addEventListener('pointerover',warm,{passive:true});
 document.addEventListener('focusin',warm,{passive:true});
 const leave=e=>{const link=internal(e.target);if(link&&link.u.href===warmKey&&(!e.relatedTarget||!link.a.contains(e.relatedTarget)))cancelWarm()};
 document.addEventListener('pointerout',leave,{passive:true});
 document.addEventListener('focusout',leave,{passive:true});
 document.addEventListener('pointerdown',cancelWarm,{passive:true});
 const reset=()=>{clearTimeout(timer);status?.remove();status=null;document.querySelectorAll('[data-navigation-pending]').forEach(a=>{a.removeAttribute('aria-busy');delete a.dataset.navigationPending})};
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const link=internal(e.target);if(!link)return;reset();link.a.setAttribute('aria-busy','true');link.a.dataset.navigationPending='';
  status=document.createElement('div');status.setAttribute('role','status');status.style.cssText='position:fixed;top:0;left:0;right:0;z-index:10000;padding:calc(8px + env(safe-area-inset-top)) 16px 8px;background:#dec99f;color:#101a22;font:14px/1.5 sans-serif;pointer-events:none';status.textContent='正在開啟 '+(link.a.textContent.trim().slice(0,32)||'作品')+'…';document.body.append(status);
  timer=setTimeout(()=>{if(status)status.textContent='連線較慢，仍在載入；可再次點擊連結重試。'},4000);
 });
 addEventListener('pageshow',reset);addEventListener('pagehide',reset);
})();
