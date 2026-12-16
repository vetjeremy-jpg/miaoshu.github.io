const cover=document.querySelector('.clearing-cover'),art=cover.querySelector('.hall-scene'),guide=cover.querySelector('.cover-guide');
const links=[...cover.querySelectorAll('.cover-choices a')], group=guide.querySelector('.cover-guide-lines'), origin=guide.querySelector('.cover-guide-origin');
const paths=links.map(link=>{
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('class','cover-trace');group.append(p);
 for(const on of ['pointerenter','focus'])link.addEventListener(on,()=>p.classList.add('active'));
 for(const off of ['pointerleave','blur'])link.addEventListener(off,()=>p.classList.remove('active'));
 return p;
});
function lay(){
 const b=cover.getBoundingClientRect(),a=art.getBoundingClientRect();if(!b.width||!a.width)return;
 const mobile=window.innerWidth<=670,x=a.x-b.x+a.width*(mobile?.478:.504),y=a.y-b.y+a.height*(mobile?.697:.681);
 cover.style.setProperty('--ring-x',x+'px'); cover.style.setProperty('--ring-y',y+'px');
 origin.setAttribute('cx',x);origin.setAttribute('cy',y);
 guide.setAttribute('viewBox',`0 0 ${guide.clientWidth} ${guide.clientHeight}`);
 links.forEach((link,i)=>{
  const r=link.getBoundingClientRect(),endX=r.x-b.x+r.width/2;
  const ky=r.top-b.top+r.height/2;
  if(Math.abs(endX-x)>40){
   const targetX=(endX<x?r.right+6:r.left-6)-b.x, c=x+(targetX-x)*.42;
   paths[i].setAttribute('d',`M ${x} ${y} C ${c} ${y}, ${c} ${ky}, ${targetX} ${ky}`);
   return;
  }
  const toBottom=r.top-b.top<y, endY=(toBottom?r.bottom:r.top)-b.y+(toBottom?5:-5), midY=y+(endY-y)*.49;
  // Route from the ring to the nearest edge, never over the button text.
  paths[i].setAttribute('d',`M ${x} ${y} C ${x+(endX-x)*.25} ${midY}, ${endX} ${midY}, ${endX} ${endY}`);
 });
}
lay();
if('ResizeObserver' in window){const observer=new ResizeObserver(lay);observer.observe(cover);observer.observe(art);links.forEach(e=>observer.observe(e));}
else window.addEventListener('resize',lay,{passive:true});
document.fonts?.ready.then(lay);
