(()=>{'use strict';
const photo=document.querySelector('.cover-photo'),svg=document.querySelector('#heroCoastMotion'),hero=document.querySelector('#heroPhoto');
if(!photo||!svg||!hero)return;
const reduced=matchMedia('(prefers-reduced-motion:reduce)');if(reduced.matches)return;
const v=document.createElement('video');v.id='seaNativeV27';v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='metadata';v.setAttribute('aria-hidden','true');v.setAttribute('playsinline','');v.setAttribute('muted','');v.setAttribute('disablepictureinpicture','');
Object.assign(v.style,{position:'absolute',left:500/1672*100+'%',top:464/941*100+'%',width:1172/1672*100+'%',height:392/941*100+'%',objectFit:'fill',pointerEvents:'none',zIndex:'1',opacity:'0',maskImage:'url(sea-video-mask-v31.webp)',webkitMaskImage:'url(sea-video-mask-v31.webp)',maskSize:'100% 100%',webkitMaskSize:'100% 100%'});
(photo.querySelector('.coast-v32-stage')||photo).insertBefore(v,svg);let visible=false,started=false,ready=false;
function show(){if(visible&&!document.hidden&&!reduced.matches){v.style.opacity='1';photo.dataset.nativeSea='playing';}}
let frames=0;function measure(now,info){if(++frames%12===0){photo.dataset.nativeSeaFrames=String(info.presentedFrames||frames);photo.dataset.nativeSeaTime=String(info.mediaTime.toFixed(3));const quality=v.getVideoPlaybackQuality?.();if(quality){photo.dataset.nativeSeaDropped=String(quality.droppedVideoFrames);photo.dataset.nativeSeaTotal=String(quality.totalVideoFrames)}}v.requestVideoFrameCallback(measure)}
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
    await new Promise((resolve,reject)=>{media.addEventListener('sourceopen',resolve,{once:true});v.addEventListener('error',reject,{once:true})});
    const sb=media.addSourceBuffer(type);
    const append=buf=>new Promise((resolve,reject)=>{const done=()=>{sb.removeEventListener('error',err);resolve()},err=()=>{sb.removeEventListener('updateend',done);reject(Error('sea segment decode'))};sb.addEventListener('updateend',done,{once:true});sb.addEventListener('error',err,{once:true});try{sb.appendBuffer(buf)}catch(e){reject(e)}});
    // Start fetching the next media fragment while this one appends.
    part(0);part(1);
    for(let i=0;i<m.parts.length;i++){if(i+1<m.parts.length)part(i+1);await append(await part(i));if(i===1)update();}
    if(media.readyState==='open')media.endOfStream();photo.dataset.nativeSeaSegments=String(m.parts.length);
   }catch(e){await blobFallback();}
  }catch(e){photo.dataset.nativeSea='fallback';v.style.opacity='0';}
 }
function stop(){v.pause();photo.dataset.nativeSea='paused';}
function update(){if(reduced.matches||document.hidden||!visible){stop();return;}if(!started){started=true;loadSource();return;}if(!v.src)return;
 v.play().then(()=>{if(ready)show()}).catch(()=>{photo.dataset.nativeSea='fallback';v.style.opacity='0'});}
v.addEventListener('loadeddata',()=>{ready=true;update()});
v.addEventListener('playing',show);
v.addEventListener('error',()=>{photo.dataset.nativeSea='fallback';v.style.opacity='0';});
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update()},{threshold:0}).observe(photo);else{visible=true;update();}
document.addEventListener('visibilitychange',update);reduced.addEventListener?.('change',update);
})();
