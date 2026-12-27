(()=>{'use strict';
const img=document.querySelector('#heroPhoto'),photo=document.querySelector('.cover-photo'),anchor=document.querySelector('#heroCoastMotion');
if(!img||!photo||!anchor)return;
const W=1672,H=941,TAU=Math.PI*2;
let started=false,shown=false,raf=0,last=0,frames=0,start=0,renderers=[];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const safe=(x,a,b)=>Math.max(a,Math.min(b,x));
function canvas(w,h){const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;}
function layer(name,x,y,w,h,scale,clip){
 const c=canvas(w*scale,h*scale);c.id=name;c.setAttribute('aria-hidden','true');
 Object.assign(c.style,{position:'absolute',left:x/W*100+'%',top:y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%',pointerEvents:'none',zIndex:'1'});
 if(clip)c.style.clipPath=clip;
 (photo.querySelector('.coast-v32-stage')||photo).insertBefore(c,anchor);return c;
}
function init(){
 if(started||(reduced.matches&&document.documentElement.dataset.coastMotion!=='on'))return;started=true;
 const sc=innerWidth>900?.82:.66;
 // Individual cropped mist and foliage patches can never cover sky or lilies.
 function patch(id,x,y,w,h,kind,amp,opacity){
  const c=layer(id,x,y,w,h,sc,'ellipse(49% 49% at 50% 50%)'),q=c.getContext('2d',{alpha:true});
  const mask=canvas(c.width,c.height),g=mask.getContext('2d',{alpha:true});
  g.translate(mask.width/2,mask.height/2);g.scale(mask.width*.5,mask.height*.5);
  const rad=g.createRadialGradient(0,0,.10,0,0,1);rad.addColorStop(0,'rgba(0,0,0,1)');rad.addColorStop(.50,'rgba(0,0,0,.91)');rad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rad;g.fillRect(-1,-1,2,2);
  c.style.opacity=String(opacity);
  c.style.webkitMaskImage='radial-gradient(ellipse at center, black 20%, rgba(0,0,0,.9) 52%, transparent 76%)';
  c.style.maskImage=c.style.webkitMaskImage;
  renderers.push(t=>{
   const f=kind==='mist';
   // Mist glides along the original bands more visibly; leaf-root stays fixed via ellipse.
   const dx=f?amp*(Math.sin(t*.57+x*.009)+.36*Math.sin(t*.37+y*.021)):amp*(Math.sin(t*1.24+y*.016)+.32*Math.sin(t*3.7+x*.03));
   const dy=f?Math.sin(t*.31+x*.004)*1.45:dx*.36;
   q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,c.width,c.height);q.globalCompositeOperation='source-over';
   q.drawImage(img,safe(x-dx,0,W-w),safe(y-dy,0,H-h),w,h,0,0,c.width,c.height);q.globalCompositeOperation='destination-in';q.drawImage(mask,0,0);q.globalCompositeOperation='source-over';
  });
 }
 // The actual forest pixels are never sampled or shifted: pure low-opacity watercolor haze.
 function mist(id,x,y,w,h,phase,opacity){
  const c=layer(id,x,y,w,h,sc,'ellipse(49% 49% at 50% 50%)'),q=c.getContext('2d',{alpha:true});
  c.style.maskImage='radial-gradient(ellipse at center, black 19%, rgba(0,0,0,.9) 50%, transparent 76%)';c.style.webkitMaskImage=c.style.maskImage;
  const sw=c.width,sh=c.height;
  renderers.push(t=>{
   q.clearRect(0,0,sw,sh);q.save();q.scale(sw,sh);
   for(let i=0;i<3;i++){
    const a=t*1.02+phase+i*1.7,ux=.47+.27*Math.sin(a)+i*.025,uy=.50+.08*Math.sin(a*.69+i);
    const spread=.23+.12*(.5+.5*Math.sin(a*.86)),vertical=.24+.075*Math.sin(a*.73);
    q.save();q.translate(ux,uy);q.scale(spread,vertical);
    const grad=q.createRadialGradient(0,0,0,0,0,1);
    const alpha=opacity*(.40+.60*Math.sin(a*.85+.9)**2)/2;
    grad.addColorStop(0,'rgba(212,216,216,'+alpha+')');grad.addColorStop(.39,'rgba(196,206,209,'+(alpha*.72)+')');grad.addColorStop(.79,'rgba(186,196,201,'+(alpha*.20)+')');grad.addColorStop(1,'rgba(186,196,201,0)');
    q.fillStyle=grad;q.fillRect(-1,-1,2,2);q.restore();
   }
   q.restore();
  });
 }
 mist('v17Mist1',190,177,340,61,.2,.81);
 mist('v17Mist2',370,238,340,65,1.4,.79);
 mist('v17Mist3',793,320,208,43,2.5,.70);
 mist('v17Mist4',979,371,259,55,3.5,.58);
 photo.dataset.localEngine='cropped-2d';start=performance.now();update();
}
function tick(now){raf=0;if(!shown||document.hidden||(reduced.matches&&document.documentElement.dataset.coastMotion!=='on')||!started)return;raf=requestAnimationFrame(tick);if(now-last<40)return;last=now;for(const render of renderers)render((now-start)/1000);photo.dataset.localFrames=String(++frames)}
function update(){if(shown&&!document.hidden&&!(reduced.matches&&document.documentElement.dataset.coastMotion!=='on')&&started){if(!raf)raf=requestAnimationFrame(tick);photo.dataset.localActive='true'}else{if(raf)cancelAnimationFrame(raf);raf=0;photo.dataset.localActive='false'}}
if('IntersectionObserver'in window)new IntersectionObserver(es=>{shown=es[0].isIntersecting;update()},{threshold:0}).observe(photo);else shown=true;
document.addEventListener('visibilitychange',update);reduced.addEventListener?.('change',update);
if(img.complete&&img.naturalWidth)requestAnimationFrame(init);else img.addEventListener('load',()=>requestAnimationFrame(init),{once:true});
})();
