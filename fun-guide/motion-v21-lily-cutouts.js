(()=>{'use strict';
const img=document.getElementById('heroPhoto'),out=document.getElementById('seaMotion'),photo=document.querySelector('.cover-photo');
if(!img||!out||!photo)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const W=1672,H=941,X=1000,Y=650,w=672,h=291;
const roots=[[1195,904],[1297,853],[1326,894],[1504,859],[1508,876],[1559,901]];
const phase=[.3,1.7,3.2,.7,2.4,4.4];
let raf=0,visible=false,ready=false,last=0,start=0,frames=0,plate,flowers;
const load=src=>new Promise((ok,fail)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=fail;i.src=src});
const q=out.getContext('2d',{alpha:true});
if(!q)return;
function draw(t){
 q.clearRect(0,0,w,h);q.drawImage(plate,0,0);
 // Rotate extracted silhouettes around their own stem roots. No background texture is sampled or moved.
 flowers.forEach((f,i)=>{
  const tt=(t+phase[i]*.32)%14.7;
  const gust=tt>1.2&&tt<6.3?Math.sin(Math.PI*(tt-1.2)/5.1)**2:tt>9.8&&tt<12.2?.38*Math.sin(Math.PI*(tt-9.8)/2.4)**2:0;
  const a=.034*Math.sin(t*1.05+phase[i])+.011*Math.sin(t*2.3+phase[i]*1.7)+gust*.020*Math.sin(t*1.6+i);
  const [rx,ry]=roots[i],x=rx-X,y=ry-Y;
  q.save();q.translate(x,y);q.rotate(a);q.translate(-x,-y);q.drawImage(f,0,0);q.restore();
 });
 out.dataset.frames=String(++frames);
}
function tick(now){raf=0;if(!visible||document.hidden||(reduce.matches&&document.documentElement.dataset.coastMotion!=='on')||!ready)return;raf=requestAnimationFrame(tick);if(now-last<42)return;last=now;draw((now-start)/1000)}
function update(){if(ready&&visible&&!document.hidden&&!(reduce.matches&&document.documentElement.dataset.coastMotion!=='on')){out.hidden=false;if(!raf)raf=requestAnimationFrame(tick);}else{if(raf)cancelAnimationFrame(raf);raf=0;if((reduce.matches&&document.documentElement.dataset.coastMotion!=='on'))out.hidden=true;}}
async function init(){try{
 [plate,...flowers]=await Promise.all(['lily-clean-plate.webp',...roots.map((_,i)=>'lily-'+i+'.webp')].map(load));
 out.width=w;out.height=h;Object.assign(out.style,{inset:'auto',left:X/W*100+'%',top:Y/H*100+'%',width:w/W*100+'%',height:h/H*100+'%',objectFit:'fill'});
 ready=true;out.dataset.lilyEngine='separate-silhouettes';start=performance.now();draw(0);update();
 }catch{out.hidden=true;}}
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update()},{threshold:0}).observe(photo);else visible=true;
document.addEventListener('visibilitychange',update);reduce.addEventListener?.('change',update);
if(img.complete&&img.naturalWidth)init();else img.addEventListener('load',init,{once:true});
})();
