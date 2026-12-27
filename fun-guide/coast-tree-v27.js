(()=>{'use strict';
const photo=document.querySelector('.cover-photo'),hero=document.querySelector('#heroPhoto'),anchor=document.querySelector('#heroCoastMotion');if(!photo||!hero||!anchor)return;
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),W=1672,H=941,X=0,Y=250,CW=380,CH=691;
const c=document.createElement('canvas');c.id='treeV26';c.width=CW;c.height=CH;c.setAttribute('aria-hidden','true');Object.assign(c.style,{position:'absolute',left:'0',top:Y/H*100+'%',width:CW/W*100+'%',height:CH/H*100+'%',pointerEvents:'none',zIndex:'1'});(photo.querySelector('.coast-v32-stage')||photo).insertBefore(c,anchor);
const q=c.getContext('2d',{alpha:true});let atlas,plate,branches,raf=0,ready=false,visible=false,start=0,last=0,frames=0;
const load=src=>new Promise((resolve,reject)=>{let img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src});
const sprite=s=>q.drawImage(atlas,s.sx,s.sy,s.w,s.h,s.x,s.y,s.w,s.h);
function draw(t){q.clearRect(0,0,CW,CH);q.drawImage(plate,0,0);
 branches.forEach((b,i)=>{
  const wave=.090*Math.sin(t*1.10+i*.67)+.024*Math.sin(t*1.91+i*1.7),gust=.8+.2*Math.sin(t*.41+i*.5),a=wave*gust,[rx,ry]=b.root;
  q.save();q.translate(rx,ry);q.rotate(a);q.translate(-rx,-ry);
  sprite(b.stem);
  b.leaves.forEach((s,j)=>{const [x,y]=s.root,flutter=.072*Math.sin(t*2.4+j*.83+i)+.028*Math.sin(t*4.2+j*1.49);
    q.save();q.translate(x,y);q.rotate(flutter);q.translate(-x,-y);sprite(s);q.restore();});
  q.restore();
 });c.dataset.frames=String(++frames);}
function tick(now){raf=0;if(!ready||!visible||document.hidden||(reduce.matches&&document.documentElement.dataset.coastMotion!=='on'))return;raf=requestAnimationFrame(tick);if(now-last<40)return;last=now;draw((now-start)/1000);}
function update(){if(ready&&visible&&!document.hidden&&!(reduce.matches&&document.documentElement.dataset.coastMotion!=='on')){c.hidden=false;if(!raf)raf=requestAnimationFrame(tick);}else{if(raf)cancelAnimationFrame(raf);raf=0;if((reduce.matches&&document.documentElement.dataset.coastMotion!=='on'))c.hidden=true;}}
async function init(){try{[atlas,plate,branches]=await Promise.all([load('tree-atlas-v26.webp'),load('tree-clean-plate.webp'),fetch('tree-sprites-v26.json').then(r=>{if(!r.ok)throw Error('shape data unavailable');return r.json()})]);ready=true;start=performance.now();photo.dataset.treeBranches=String(branches.length);photo.dataset.treeLeaves=String(branches.reduce((n,b)=>n+b.leaves.length,0));draw(0);update();}catch{c.hidden=true;photo.dataset.treeState='unavailable';}}
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;update()},{threshold:0}).observe(photo);else visible=true;
document.addEventListener('visibilitychange',update);reduce.addEventListener?.('change',update);if(hero.complete&&hero.naturalWidth)init();else hero.addEventListener('load',init,{once:true});
})();
