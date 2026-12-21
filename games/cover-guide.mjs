const cover=document.querySelector('.clearing-cover');
const art=cover.querySelector('.hall-scene'),guide=cover.querySelector('.cover-guide');
const label=cover.querySelector('#ring-entrance-label');
const ringGroup=guide.querySelector('.cover-activation-rings');
const rings=Array.from({length:4},(_,i)=>{
 const ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
 ring.setAttribute('class','cover-activation-ring');
 ring.style.setProperty('--ring-delay',`${i*42}ms`);ringGroup.append(ring);return ring;
});
const layouts={
 wide:[[.066,.012,0],[.159,.031,.003],[.233,.044,.008],[.392,.082,.025]],
 phone:[[.089,.014,0],[.212,.038,.004],[.310,.054,.012],[.511,.084,.026]]
};
const path=guide.querySelector('.cover-trace');
function lay(){
 const b=cover.getBoundingClientRect(),a=art.getBoundingClientRect();
 const r=label.getBoundingClientRect();
 if(!b.width||!a.width||!r.width||!r.height||!guide.clientWidth||!guide.clientHeight){path.setAttribute('visibility','hidden');return;}
 const mobile=window.innerWidth<=670;
 const x=a.x-b.x+a.width*(mobile?.478:.504),y=a.y-b.y+a.height*(mobile?.697:.681);
 cover.style.setProperty('--ring-x',x+'px');
 cover.style.setProperty('--ring-y',y+'px');
 guide.setAttribute('viewBox',`0 0 ${guide.clientWidth} ${guide.clientHeight}`);
 const table=mobile?layouts.phone:layouts.wide;
 rings.forEach((ring,i)=>{
  const [rx,ry,offset]=table[i];
  for(const [k,v] of Object.entries({cx:x,cy:y+offset*a.height,rx:rx*a.width,ry:ry*a.height}))ring.setAttribute(k,v);
 });
 const startX=r.right-b.left+4;
 const startY=mobile?(r.top-b.top>y?r.top-b.top+2:r.bottom-b.top-1):(r.top+r.height/2-b.top);
 const dx=x-startX,dy=y-startY,ratio=9/Math.max(9,Math.hypot(dx,dy));
 const endX=x-dx*ratio,endY=y-dy*ratio;
 path.setAttribute('d',`M ${startX} ${startY} L ${endX} ${endY}`);
 path.removeAttribute('visibility');
}
lay();
if('ResizeObserver' in window){const observer=new ResizeObserver(lay);[cover,art,label].forEach(e=>observer.observe(e));}
window.addEventListener('resize',lay,{passive:true});
document.fonts?.ready.then(lay);
