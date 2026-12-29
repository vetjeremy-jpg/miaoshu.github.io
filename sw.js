const CACHE='moonlit-shell-v124';
const PAGES='moonlit-pages-v6';
const TRAVEL_PAGES='moonlit-travel-homes-v1';
const MAX_PAGES=24;
const NAVIGATION_TIMEOUT=180;
const RUNTIME='moonlit-runtime-v1';
const SKY_ASSETS=new Set(['milky-way-bardon-desktop.webp','milky-way-bardon-mobile.webp','milky-way-eso-panorama-desktop.webp','milky-way-eso-panorama-mobile.webp','moonlit-galaxy-1224-desktop.webp','moonlit-galaxy-1224-mobile.webp','moonlit-galaxy-1224-tall-desktop.webp','moonlit-galaxy-1224-tall-mobile.webp','moonlit-galaxy-1224-deep-desktop.webp','moonlit-galaxy-1224-deep-mobile.webp','moonlit-galaxy-1224-narrow-desktop.webp','moonlit-galaxy-1224-narrow-mobile.webp','moonlit-lower-stars-photographic.webp','moonlit-galaxy-1224-native-lossless.webp','moonlit-galaxy-1224-cloud-depth-lossless.webp']);

const MAX_RUNTIME=64;
const keepAlive=(event,work)=>event.waitUntil(work.catch(()=>{}));
const trimRuntime=async cache=>{const keys=await cache.keys();await Promise.all(keys.slice(0,Math.max(0,keys.length-MAX_RUNTIME)).map(key=>cache.delete(key)))};
const SCOPE='/miaoshu.github.io/';
const trimPages=async cache=>{const keys=await cache.keys();if(keys.length>MAX_PAGES)await Promise.all(keys.slice(0,keys.length-MAX_PAGES).map(key=>cache.delete(key)));};
const pageKey=req=>{const u=new URL(req.url);for(const key of [...u.searchParams.keys()])if(key==='v'||key==='fbclid'||key==='gclid'||key.startsWith('utm_'))u.searchParams.delete(key);return new Request(u.href,{method:'GET',headers:{accept:'text/html'}})};
const sharedRuntimeAliases=['20261018-runtime31','20261106-album-focus','20261121-album-layout','20261207-pointer-intent1'];
const SHELL=[
 SCOPE,
 SCOPE+'site.webmanifest',
 SCOPE+'assets/homepage-inline.css?v=20261226-galaxy5-perf4',
 SCOPE+'assets/moonlit-v2.js?v=20261224-copy1',
 SCOPE+'assets/moonlit-home-loader.js?v=20261211-photo-only1',
 SCOPE+'assets/mobile-safety.css?v=20261004-books1'
];
const LAZY_ASSETS=[
 SCOPE+'assets/moon-motion.css?v=20261225-v17-perf3',
 SCOPE+'assets/moon-motion.js?v=20261226-v17-perf4',
 SCOPE+'assets/icons/icon-192.png',
 SCOPE+'assets/icons/icon-512.png',
 SCOPE+'assets/icons/moonlit-goldcat-192-1224.png',
 SCOPE+'assets/icons/moonlit-goldcat-512-1224.png',
 SCOPE+'assets/icons/moonlit-goldcat-large-192-1224.png',
 SCOPE+'assets/icons/moonlit-goldcat-large-512-1224.png',
 SCOPE+'assets/icons/moonlit-goldcat-frame-192-1226.png',
 SCOPE+'assets/icons/moonlit-goldcat-frame-512-1226.png',
 SCOPE+'assets/icons/moonlit-crescent-192-1229.png',
 SCOPE+'assets/icons/moonlit-crescent-512-1229.png',
 SCOPE+'assets/moonlit-home-content.js?v=20261004-curation-retired1',
 SCOPE+'assets/moonlit-home-idle.js?v=20261207-scroll-range-cache1',
 SCOPE+'assets/moonlit-home-reading-state.js?v=20261101-live-state1',
 SCOPE+'assets/moonlit-gallery-content.js?v=20261224-copy1',
 SCOPE+'assets/moonlit-footer.js?v=20261224-copy1',
 SCOPE+'assets/moonlit-refinement-home.js?v=20261101-current1',
 SCOPE+'assets/moonlit-refinement-reader.js?v=20261205-reader-controls1',
 SCOPE+'assets/moonlit-refinement.css?v=20261004-comfort2',
 SCOPE+'assets/moonlit-refinement-reader.css?v=20261003-paper1',
 SCOPE+'assets/moonlit-refinement-reader.css?v=reader-immersive-20261224-v2',
 SCOPE+'assets/moonlit-refinement-reader.css?v=reader-immersive-20261224-v3'
];
const VERSIONED_ASSETS=new Set([...SHELL,...LAZY_ASSETS].map(item=>{const u=new URL(item,self.location.origin);return u.pathname+u.search}));

self.addEventListener('install',event=>{
 event.waitUntil(
  caches.open(CACHE).then(cache=>Promise.all(SHELL.map(async url=>{
   const res=await fetch(url,{cache:'reload'});
   if(!res.ok)throw new Error('Critical shell fetch failed: '+url);
   await cache.put(url,res);
  }))).then(()=>self.skipWaiting())
 );
});

self.addEventListener('activate',event=>{
 event.waitUntil(
  caches.keys()
   .then(keys=>Promise.all(keys.filter(key=>(key.startsWith('moonlit-shell-')&&key!==CACHE)||(key.startsWith('moonlit-pages-')&&key!==PAGES)||(key.startsWith('moonlit-runtime-')&&key!==RUNTIME)).map(key=>caches.delete(key))))
   
   .then(async()=>{const cache=await caches.open(PAGES);for(const request of await cache.keys()){const path=new URL(request.url,self.location.origin).pathname;if(path===SCOPE||path===SCOPE+'index.html'||path===SCOPE+'books/fushengsuiyue/trial-20261224.html'||path===SCOPE+'books/fushengsuiyue/fullscreen-trial-20261224.html'||path===SCOPE+'search/'||path===SCOPE+'search/index.html'||path===SCOPE+'games/'||path===SCOPE+'games/index.html')await cache.delete(request)}})
   .then(()=>self.clients.claim())
 );
});

const recentlyWarmed=new Map(),warming=new Set();
self.addEventListener('message',event=>{
 if(event.data?.type!=='moonlit:prefetch')return;
 let url;try{url=new URL(event.data.url,self.location.origin)}catch{return}
 if(url.origin!==self.location.origin||!url.pathname.startsWith(SCOPE)||!(/\/$|\.html$/.test(url.pathname)))return;
 url.hash='';
 const key=url.href;
 if(warming.has(key)||warming.size>=3||(recentlyWarmed.has(key)&&Date.now()-recentlyWarmed.get(key)<30000))return;warming.add(key);
 if(recentlyWarmed.size>8)recentlyWarmed.delete(recentlyWarmed.keys().next().value);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000);
 event.waitUntil(fetch(url.href,{cache:'no-cache',signal:controller.signal,priority:'low'}).then(async res=>{if(!res.ok)return;const cache=await caches.open(PAGES);const request=pageKey({url:url.href});await cache.delete(request);await cache.put(request,res);recentlyWarmed.set(key,Date.now());await trimPages(cache)}).catch(()=>{}).finally(()=>{warming.delete(key);clearTimeout(timer)}));
});

self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==location.origin||!url.pathname.startsWith(SCOPE))return;

 // Prefer fresh HTML, but let warmed pages remain usable when the network stalls.
 // Keep the original request alive so a timeout never cancels the cache refresh.
 if(req.mode==='navigate'){
  url.hash='';
  const cameraPage=url.pathname===SCOPE+'games/camera/'||url.pathname===SCOPE+'games/camera/index.html';
  const harborPage=url.pathname===SCOPE+'games/'||url.pathname===SCOPE+'games/index.html';
  const homepage=url.pathname===SCOPE||url.pathname===SCOPE+'index.html';
  const travelHomepage=url.pathname===SCOPE+'fun-guide/'||url.pathname===SCOPE+'fun-guide/index.html';
  const navigationCache=travelHomepage?TRAVEL_PAGES:PAGES;
  const navigate=()=>{
   let timer;
   const network=(cameraPage||harborPage||homepage||travelHomepage)?fetch(req,{cache:'no-cache'}):fetch(req);
   const fresh=network
    .then(res=>{
     if(res&&res.ok){
      const copy=res.clone(),key=pageKey(req);
      keepAlive(event,caches.open(navigationCache).then(async cache=>{await cache.delete(key);await cache.put(key,copy);await trimPages(cache)}));
     }
     return res;
    })
    .catch(async()=>{
     const hit=travelHomepage?await caches.open(TRAVEL_PAGES).then(cache=>cache.match(pageKey(req))).catch(()=>undefined)||await caches.match(pageKey(req)).catch(()=>undefined):await caches.match(pageKey(req)).catch(()=>undefined);
     if(hit)return hit;
     if(url.pathname===SCOPE||url.pathname===SCOPE+'index.html')return await caches.match(SCOPE).catch(()=>undefined)||Response.error();
     return Response.error();
    });
   keepAlive(event,fresh.then(()=>{}));
   if(cameraPage||harborPage)return fresh;
   if(travelHomepage)return fresh; // Never race a stale installed travel homepage against the network.
   const cachedAfterDeadline=new Promise(resolve=>{
    timer=setTimeout(()=>{
     caches.match(pageKey(req)).then(async hit=>{
      if(!hit&&(url.pathname===SCOPE||url.pathname===SCOPE+'index.html'))hit=await caches.match(SCOPE);
      if(hit)resolve(hit); // Cache misses keep waiting for the network.
     }).catch(()=>{});
    },NAVIGATION_TIMEOUT);
   });
   return Promise.race([fresh,cachedAfterDeadline]).finally(()=>clearTimeout(timer));
  };
  // Prefetch already revalidated this exact URL. Do not download it again just
  // because the user tapped the link. Explicit reloads still check the network.
  const warm=recentlyWarmed.get(url.href);
  const useWarm=!cameraPage&&!harborPage&&!homepage&&!travelHomepage&&warm&&Date.now()-warm<30000&&req.cache!=='reload'&&req.cache!=='no-cache'&&req.cache!=='no-store';
  event.respondWith(useWarm?caches.match(pageKey(req)).catch(()=>undefined).then(hit=>hit||navigate()):navigate());
  return;
 }

 // Upgrade older novel documents without discarding their offline fallback.
 if(url.pathname===SCOPE+'books/reader.js'&&['20261018-response2','20260930-reading-mode','20261101-responsive1','20261101-sharing1','20261101-search2','20261106-bookshelf','20261205-controls-a11y2','20261207-reader-scroll-response1','20261207-reader-startup-fix1','20261207-instant-reader-dock1','20261207-instant-reader-dock2','reader-controls-20261221','reader-immersive-20261222','reader-immersive-20261224-v2','reader-immersive-20261224-v3'].includes(url.searchParams.get('v'))){
  const previous=new URL(url.href);previous.searchParams.set('v','20261106-chapter-jump');
  const priorDock=new URL(url.href);priorDock.searchParams.set('v','20261207-instant-reader-dock1');
  const startup=new URL(url.href);startup.searchParams.set('v','20261207-reader-startup-fix1');
  const previousRelease=new URL(url.href);previousRelease.searchParams.set('v','20261207-instant-reader-dock2');
  const lastStable=new URL(url.href);lastStable.searchParams.set('v','reader-controls-20261221');
  const priorImmersive=new URL(url.href);priorImmersive.searchParams.set('v','reader-immersive-20261222');
  const priorV2=new URL(url.href);priorV2.searchParams.set('v','reader-immersive-20261224-v2');
  const current=new URL(url.href);current.searchParams.set('v','reader-immersive-20261224-v3');
  event.respondWith(caches.open(RUNTIME).then(async cache=>{
   const hit=await cache.match(current.href);if(hit)return hit;
   try{const res=await fetch(current.href,{cache:'reload'});if(!res.ok)throw Error('reader unavailable');const copy=res.clone();keepAlive(event,cache.put(current.href,copy));return res}catch{return await cache.match(priorV2.href)||await cache.match(priorImmersive.href)||await cache.match(lastStable.href)||await cache.match(previousRelease.href)||await cache.match(priorDock.href)||await cache.match(startup.href)||await cache.match(previous.href)||await cache.match(req)||Response.error()}
  }));return;
 }
 // Older warmed reader HTML must receive the same approved immersive stylesheet.
 if(url.pathname===SCOPE+'assets/moonlit-refinement-reader.css'&&['20261003-paper1','reader-controls-20261221','reader-immersive-20261224-v2'].includes(url.searchParams.get('v'))){
  const current=new URL(url.href);current.searchParams.set('v','reader-immersive-20261224-v3');
  event.respondWith(caches.open(CACHE).then(async cache=>{
   const hit=await cache.match(current.href);if(hit)return hit;
   try{const res=await fetch(current.href,{cache:'reload'});if(!res.ok)throw Error('reader styles unavailable');const copy=res.clone();keepAlive(event,cache.put(current.href,copy));return res}catch{return await caches.match(req)||Response.error()}
  }));return;
 }
 if(url.pathname===SCOPE+'books/reader-audio-fallback.js'&&url.searchParams.get('v')==='20261018-response2'){
  const current=new URL(url.href);current.searchParams.set('v','20261101-controls2');
  event.respondWith(caches.open(RUNTIME).then(async cache=>{const hit=await cache.match(current.href);if(hit)return hit;try{const res=await fetch(current.href,{cache:'reload'});if(!res.ok)throw Error('audio reader unavailable');const copy=res.clone();keepAlive(event,cache.put(current.href,copy));return res}catch{return await cache.match(req)||Response.error()}}));return;
 }
 // Cached pages with the previous shared runtime get the same new click behavior.
 if(url.pathname===SCOPE+'assets/moonlit-v2.js'&&sharedRuntimeAliases.includes(url.searchParams.get('v'))){
  const current=new URL(url.href);current.searchParams.set('v','20261224-copy1');
  event.respondWith(caches.match(current.href).then(hit=>hit||fetch(current.href).catch(()=>caches.match(req).then(old=>old||Response.error()))));
  return;
 }
 // An old home HTML may still be displayed once while the app updates. Its
 // previous sky stylesheet aliases must render the new home visual too.
 if(url.pathname===SCOPE+'assets/homepage-inline.css'&&['20261224-galaxy1','20261224-galaxy2','20261224-galaxy3-deep','20261224-galaxy4-narrow','20261224-galaxy4-starlight','20261224-galaxy4-photo-stars','20261224-galaxy4-native-lossless','20261224-galaxy5-cloud-depth-lossless'].includes(url.searchParams.get('v'))){
  const current=SCOPE+'assets/homepage-inline.css?v=20261226-galaxy5-perf4';
  event.respondWith(caches.open(CACHE).then(async cache=>{
   const hit=await cache.match(current);if(hit)return hit;
   try{const response=await fetch(current,{cache:'reload'});if(response.ok)keepAlive(event,cache.put(current,response.clone()));return response}catch{return await caches.match(req)||Response.error()}
  }));return;
 }
 // Refresh the search index and numeric chapter logic for already-warmed search HTML.
 if((url.pathname===SCOPE+'search/index-data.js'||url.pathname===SCOPE+'search/search.js')&&url.searchParams.has('v')){
  const current=new URL(url.href);current.searchParams.set('v','20261224-fusheng-revision1');
  event.respondWith(caches.open(RUNTIME).then(async cache=>{
   const hit=await cache.match(current.href);if(hit)return hit;
   try{const response=await fetch(current.href,{cache:'reload'});if(!response.ok)throw Error('search unavailable');const copy=response.clone();keepAlive(event,cache.put(current.href,copy));return response}catch{return await cache.match(req)||Response.error()}
  }));return;
 }
 const assetKey=url.pathname+url.search;
 if(VERSIONED_ASSETS.has(assetKey)){
  event.respondWith(
   caches.match(req).then(hit=>hit||fetch(req).then(res=>{
    if(res&&res.ok){const copy=res.clone();keepAlive(event,caches.open(CACHE).then(cache=>cache.put(req,copy)))}
    return res;
   }))
  );
  return;
 }
 // Cache only first-party styles/scripts after use. Never copy external photos.
 if(req.destination==='image'&&url.pathname.startsWith(SCOPE+'assets/optimized/')&&SKY_ASSETS.has(url.pathname.split('/').at(-1))){
  event.respondWith(caches.open(CACHE).then(async cache=>{
   const cached=await cache.match(req);if(cached)return cached;
   const response=await fetch(req);
   if(response.ok)keepAlive(event,cache.put(req,response.clone()));
   return response;
  }));
  return;
 }
 if(['style','script'].includes(req.destination)){
  const network=()=>fetch(req).then(res=>{
   if(res.ok){const copy=res.clone();keepAlive(event,caches.open(RUNTIME).then(async cache=>{await cache.put(req,copy);await trimRuntime(cache)}))}
   return res;
  }).catch(async()=>{const cache=await caches.open(RUNTIME);return await cache.match(req)||Response.error()});
  // Versioned URLs identify immutable releases; revisits need no network round trip.
  event.respondWith(url.searchParams.get('v')?caches.open(RUNTIME).then(async cache=>await cache.match(req)||network()):network());
 }
});
