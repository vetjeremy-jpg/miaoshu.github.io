(()=>{'use strict';
const photo=document.querySelector('.cover-photo'),svg=document.querySelector('#heroCoastMotion'),hero=document.querySelector('#heroPhoto');
if(!photo||!svg||!hero)return;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');if((reduced.matches&&document.documentElement.dataset.coastMotion!=='on'))return;
const appleMobile=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const v=document.createElement('video');v.id='seaNativeV27';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='auto';if(appleMobile){v.autoplay=true;v.setAttribute('autoplay','');v.setAttribute('webkit-playsinline','')}v.setAttribute('aria-hidden','true');v.setAttribute('playsinline','');v.setAttribute('muted','');v.setAttribute('disablepictureinpicture','');
Object.assign(v.style,{position:'absolute',left:500/1672*100+'%',top:464/941*100+'%',width:1172/1672*100+'%',height:392/941*100+'%',objectFit:'fill',pointerEvents:'none',zIndex:'1',opacity:'0',transition:'opacity 160ms linear',maskImage:'url(sea-video-mask-v31.webp)',webkitMaskImage:'url(sea-video-mask-v31.webp)',maskSize:'100% 100%',webkitMaskSize:'100% 100%'});
(photo.querySelector('.coast-v32-stage')||photo).insertBefore(v,svg);let visible=false,started=false,ready=false,shown=false,playedFrames=0,pendingPlay=false,startTimer=0;
function markFallback(reason){if(shown)return;photo.dataset.nativeSea='fallback';photo.dataset.nativeSeaReason=reason;v.style.opacity='0';document.dispatchEvent(new Event('coast-v32-stable'));}photo.dataset.nativeSea='preparing';
function bufferedAhead(){try{for(let i=0;i<v.buffered.length;i++)if(v.buffered.start(i)<=v.currentTime+.12&&v.buffered.end(i)>=v.currentTime)return v.buffered.end(i)-v.currentTime;}catch{}return 0}
function show(){if(visible&&!document.hidden&&!(reduced.matches&&document.documentElement.dataset.coastMotion!=='on')&&v.readyState>=2&&!v.paused){if(!shown){shown=true;clearTimeout(startTimer);firstShownAt=performance.now();photo.dataset.nativeSeaFirstPaintMs=String(Math.round(firstShownAt));photo.dataset.nativeSeaInitialBuffer=String(bufferedAhead().toFixed(2));v.style.opacity='1';setTimeout(()=>document.dispatchEvent(new Event('coast-v32-stable')),2100)}if(photo.dataset.nativeSea!=='playing')photo.dataset.nativeSea='playing';}}
function maybeShow(){if(shown)return;if(playedFrames>=2&&(bufferedAhead()>=1.75||v.readyState===4||(appleMobile&&v.currentTime>.08&&v.readyState>=3))){show();photo.dataset.nativeSeaStartup='buffered';}}
let frames=0,firstShownAt=0,lastPresented=0,startGap=0;function measure(now,info){playedFrames++;maybeShow();if(firstShownAt&&now-firstShownAt<=2200&&lastPresented){startGap=Math.max(startGap,now-lastPresented);photo.dataset.nativeSeaStartupGapMs=String(Math.round(startGap))}lastPresented=now;if(++frames%12===0){photo.dataset.nativeSeaFrames=String(info.presentedFrames||frames);photo.dataset.nativeSeaTime=String(info.mediaTime.toFixed(3));const quality=v.getVideoPlaybackQuality?.();if(quality){photo.dataset.nativeSeaDropped=String(quality.droppedVideoFrames);photo.dataset.nativeSeaTotal=String(quality.totalVideoFrames)}}v.requestVideoFrameCallback(measure)}
if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(measure);
// The public deployment streams small fMP4 fragments. This is a codec-copy,
 // preserving every approved video frame and avoiding the first full download.
 let assembling=false,mediaObjectURL=null;
 const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error('sea segment unavailable');return r.arrayBuffer();};
 async function loadSource(){
  if(assembling)return;assembling=true;
  try{
   const r=await fetch('coast-v32-segments/manifest.json');if(!r.ok)throw Error('sea manifest unavailable');const m=await r.json();
   const base='coast-v32-segments/',type='video/mp4; codecs="'+m.codec+'"';
   const cache=new Map(),part=idx=>{if(!cache.has(idx))cache.set(idx,get(base+m.parts[idx]));return cache.get(idx)};
   const blobFallback=async()=>{const a=await Promise.all(m.parts.map((_,i)=>part(i)));if(mediaObjectURL)URL.revokeObjectURL(mediaObjectURL);mediaObjectURL=URL.createObjectURL(new Blob(a,{type:'video/mp4'}));v.src=mediaObjectURL;update()};
   const Engine=window.MediaSource||window.ManagedMediaSource;
   if(!Engine||!Engine.isTypeSupported(type)){await blobFallback();return}
   try{
    const media=new Engine();v.disableRemotePlayback=true;mediaObjectURL=URL.createObjectURL(media);v.src=mediaObjectURL;
    await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('media open timeout')),2500);media.addEventListener('sourceopen',()=>{clearTimeout(timeout);resolve()},{once:true});v.addEventListener('error',()=>{clearTimeout(timeout);reject(Error('media error'))},{once:true})});
    const sb=media.addSourceBuffer(type);
    const append=buf=>new Promise((resolve,reject)=>{const done=()=>{sb.removeEventListener('error',err);resolve()},err=()=>{sb.removeEventListener('updateend',done);reject(Error('sea segment decode'))};sb.addEventListener('updateend',done,{once:true});sb.addEventListener('error',err,{once:true});try{sb.appendBuffer(buf)}catch(e){reject(e)}});
    // Start fetching the next media fragment while this one appends.
    part(0);part(1);
    for(let i=0;i<m.parts.length;i++){if(i+1<m.parts.length)part(i+1);await append(await part(i));if(i===1)update();}
    if(media.readyState==='open')media.endOfStream();photo.dataset.nativeSeaSegments=String(m.parts.length);
   }catch(e){await blobFallback();}
  }catch(e){markFallback('segment-load-error');}
 }
function begin(){if(started)return;started=true;if(appleMobile){photo.dataset.nativeSeaEngine='native-mobile';v.src='sea-native-mobile-v32.mp4?v=32-ios1';v.load()}else{photo.dataset.nativeSeaEngine='segments';loadSource()}startTimer=setTimeout(()=>{if(visible&&!shown)markFallback('startup-timeout')},7000);}
function stop(){if(!v.paused)v.pause();photo.dataset.nativeSea=shown?'paused':(photo.dataset.nativeSea==='fallback'?'fallback':'preparing');}
function update(){
 if((reduced.matches&&document.documentElement.dataset.coastMotion!=='on')||document.hidden||!visible){stop();return;}
 begin();if(!v.src)return;
 if(!shown&&bufferedAhead()<2&&v.readyState<4){if(v.readyState>=2&&v.paused&&!pendingPlay){pendingPlay=true;v.play().catch(()=>markFallback('autoplay-denied')).finally(()=>{pendingPlay=false});}return;}
 if(shown&&!v.paused){show();return}
 if(!v.paused){maybeShow();return}if(pendingPlay)return;
 pendingPlay=true;v.play().then(()=>{if(!v.requestVideoFrameCallback){playedFrames=2;maybeShow()}}).catch(()=>markFallback('autoplay-denied')).finally(()=>{pendingPlay=false});
}
v.addEventListener('loadeddata',()=>{ready=true;update()});
v.addEventListener('playing',()=>{if(!v.requestVideoFrameCallback){playedFrames=2;maybeShow()}else if(shown)show()});
for(const ev of ['progress','canplay','canplaythrough','loadedmetadata'])v.addEventListener(ev,update);
v.addEventListener('waiting',()=>{if(shown&&performance.now()-firstShownAt<2300)photo.dataset.nativeSeaStartupWait=String(Number(photo.dataset.nativeSeaStartupWait||0)+1)});
v.addEventListener('timeupdate',()=>{if(!v.paused&&v.currentTime>.04){playedFrames=Math.max(2,playedFrames);maybeShow()}});
v.addEventListener('error',()=>{markFallback('media-error');
  if(appleMobile&&v.src.includes('sea-native-mobile-v32.mp4')&&!v.dataset.retried){v.dataset.retried='1';loadSource();}
});
document.addEventListener('pointerup',()=>{if(visible&&!shown&&photo.dataset.nativeSea==='fallback')update()},{passive:true});
window.addEventListener('pageshow',update);
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update()},{threshold:0}).observe(photo);else{visible=true;update();}
document.addEventListener('visibilitychange',update);reduced.addEventListener?.('change',update);begin();
})();
