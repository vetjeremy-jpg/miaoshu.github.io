(()=>{'use strict';
const img=document.getElementById('heroPhoto'), out=document.getElementById('seaMotion'),ctx=out.getContext('2d'),status=document.getElementById('seaStatus');
const W=1672,H=941;
// Full-resolution desktop replacement avoids an enlarged translucent or blurred flower patch.
if(window.matchMedia('(min-width:901px)').matches){out.width=W;out.height=H}
const CW=out.width,CH=out.height,sx=CW/W,sy=CH/H,TAU=2*Math.PI;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const shore=[[584,604,644],[650,573,670],[730,555,727],[810,537,770],[890,528,800],[970,510,817],[1040,500,834],[1100,489,788],[1160,480,754],[1240,476,748],[1320,474,732],[1400,473,713],[1480,471,690],[1560,469,674],[1672,469,680]];
const flowers=[{x:1178,y:824,rx:57,ry:104,phi:.3,rootX:1230,rootY:915},{x:1269,y:782,rx:50,ry:96,phi:1.7,rootX:1304,rootY:920},{x:1414,y:811,rx:55,ry:99,phi:3.2,rootX:1442,rootY:930},{x:1464,y:748,rx:67,ry:100,phi:.7,rootX:1417,rootY:933},{x:1585,y:725,rx:65,ry:93,phi:2.4,rootX:1530,rootY:900},{x:1581,y:812,rx:60,ry:95,phi:4.4,rootX:1540,rootY:936}];
let source,frame,points=[],running=true,raf,last=0,count=0,start=performance.now();
function bounds(x){if(x<shore[0][0])return null;for(let i=1;i<shore.length;i++)if(x<=shore[i][0]){let a=shore[i-1],b=shore[i],t=(x-a[0])/(b[0]-a[0]);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}return shore[shore.length-1].slice(1)}
// Foreground seam follows the same contour as the source-safe sea mask.
const foreground=[[1020,857],[1080,815],[1120,789],[1165,777],[1205,760],[1240,744],[1300,738],[1360,718],[1420,704],[1490,690],[1570,675],[1672,670]];
function foregroundY(x){if(x<foreground[0][0])return H;for(let i=1;i<foreground.length;i++){const a=foreground[i-1],b=foreground[i];if(x<=b[0])return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])}return foreground.at(-1)[1]}
function rgba(x,y,ch){x=clamp(x,0,CW-2);y=clamp(y,0,CH-2);const ix=x|0,iy=y|0,fx=x-ix,fy=y-iy,i=4*(iy*CW+ix)+ch,a=source[i]*(1-fx)+source[i+4]*fx,b=source[i+CW*4]*(1-fx)+source[i+CW*4+4]*fx;return a*(1-fy)+b*fy}
function init(){const base=document.createElement('canvas');base.width=CW;base.height=CH;const c=base.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0,CW,CH);source=c.getImageData(0,0,CW,CH).data;frame=ctx.createImageData(CW,CH);
for(let i=0;i<CH;i++)for(let j=0;j<CW;j++){const x=j/sx,y=i/sy,k=(i*CW+j)*4;let b=bounds(x),water=0,depth=0,foam=0;if(b&&y>b[0]&&y<b[1]){const up=y-b[0],down=b[1]-y;water=smooth(up/19)*smooth(down/22)*smooth((x-584)/43);depth=clamp(up/Math.max(70,b[1]-b[0]));foam=1-smooth(down/53)}let fl=-1,fm=0;for(let q=0;q<flowers.length;q++){const f=flowers[q],d=Math.hypot((x-f.x)/f.rx,(y-f.y)/f.ry),head=smooth((1-d)/.46)*smooth((941-y)/37),progress=clamp((y-f.y)/Math.max(56,f.rootY-f.y)),stalkX=f.x+(f.rootX-f.x)*progress,leafWidth=18+14*Math.sin(Math.PI*progress),stalk=y>=f.y&&y<=f.rootY?smooth((leafWidth-Math.abs(x-stalkX))/leafWidth)*smooth(progress*4)*smooth((1-progress)*5):0,m=Math.max(head,stalk*.83);if(m>fm){fm=m;fl=q}}if(fm>0.03&&y<696)fm=0;fm*=smooth((y-foregroundY(x))/12);
// Deform the local flower and leaf texture continuously, including the boundaries.
if(fm>.008){points.push({j,i,k,x,y,water:0,depth:0,foam:0,fl,fm})}}
// Cache the static per-pixel geometry and colour; avoid recomputing coordinates in every animation frame.
for(const p of points){const {x,y,k}=p;if(p.water>.008){const distance=y-.285*x,stretch=.91+.13*p.depth,outer=(1-smooth((p.depth-.13)/.44))*(1-smooth(p.foam/.08)),lum=(source[k]+source[k+1]+source[k+2])/3,near=smooth((p.foam-.02)/.98),originalFoam=smooth((lum-102)/80)*smooth((37-Math.abs(source[k]-source[k+2]))/37),foamSharp=originalFoam*(.43+.57*near),warm=smooth((source[k]-source[k+2]-3)/39);p.outer=outer;p.basePhase=distance/48/stretch+.11*Math.sin(x*.011)+.045*Math.sin(x*.031);p.phaseRate=7.9/48/stretch;p.curve=outer*.22*Math.sin(x*.018+distance*.007);p.ampBase=(3.9+7.1*p.depth)*(.76+.24*Math.sin(.012*x+1.3));p.lum=lum;p.near=near;p.originalFoam=originalFoam;p.foamSharp=foamSharp;p.retain=1-.52*foamSharp;p.warm=warm;p.contrast=(.76+.24*clamp((lum-60)/110))*(1-.32*foamSharp);}
if(p.fm>.008&&p.fl>=0){const f=flowers[p.fl];p.bend=Math.pow(clamp((f.rootY-y)/Math.max(65,f.rootY-f.y)),.94)}}
start=performance.now();raf=requestAnimationFrame(draw)}
function draw(now){if(!running)return;raf=requestAnimationFrame(draw);if(now-last<42||!frame)return;last=now;const t=Math.max(0,(now-start)/1000),d=frame.data;
const gusts=flowers.map((f,q)=>{const tt=(t+f.phi*.32)%14.7,gust=tt>1.2&&tt<6.3?Math.sin(Math.PI*(tt-1.2)/5.1)**2:tt>9.8&&tt<12.2?.38*Math.sin(Math.PI*(tt-9.8)/2.4)**2:0;const lean=gust*Math.sin((tt-1.2)*.68+f.phi*.82),tip=gust*(.56+.44*Math.sin(tt*1.25+f.phi)),flutter=(q>=2?1:.50)*gust*Math.sin(tt*(5.5+.47*q)+f.phi*2.7),flutterY=(q>=2?.84:.38)*gust*Math.sin(tt*(6.4+.31*q)+f.phi*1.9);return [9.0*lean+2.0*tip+4.5*flutter,2.1*tip-1.2*lean+3.0*flutterY]});
for(const p of points){let a=p.water,m=p.fm,dx=0,dy=0,light=1,tint=0,foamSharp=0;const {x,y,j,i,k}=p;if(a>.008){
 // Restore the visibly rolling V9 wave geometry. Its moving front travels only toward shore.
 const outer=p.outer,phase=p.basePhase-p.phaseRate*t,ang=TAU*phase+p.curve;
 const major=Math.sin(ang),minor=Math.sin(ang*1.48+1.3),crest=Math.pow(Math.max(0,Math.sin(ang+.62)),3.6),envelope=.82+.18*Math.sin(t*.35+.016*x);
 const amp=p.ampBase*envelope,shift=amp*(major+(.19+.08*outer)*minor);
 const near=p.near,originalFoam=p.originalFoam;
 foamSharp=p.foamSharp;
 // Keep water-particle displacement small at the whitewater boundary, where whole-pixel details matter.
 const retain=p.retain;
 dx=(shift+2.9*crest)*a*retain*(1-.17*outer);dy=(-shift*(.66+.17*outer)-1.7*crest)*a*retain;
 // The phase-front's slopes brighten and darken together with the visible shape, with the existing sea colour intact.
 const warm=p.warm;
 light=1+((.075+.115*p.depth+.012*outer)*crest-.045*Math.max(0,-major))*a*p.contrast;
 tint=a*(1-warm)*(1-.8*foamSharp)*(.39*Math.cos(ang)+.48*crest-.38*Math.max(0,-major));
 // Only original coast foam moves backwards in the short backwash. Its sharp texture translates together.
 if(near>.02){const washPhase=(phase+.16)%1,swash=Math.sin(TAU*washPhase)+.22*Math.sin(TAU*washPhase*2-.6);dx+=3.6*swash*near*a*originalFoam;dy-=2.7*swash*near*a*originalFoam;light+=.035*near*originalFoam*a*crest}

 }
 if(m>.008&&p.fl>=0){const bend=p.bend,g=gusts[p.fl];dx+=m*bend*g[0];dy+=m*bend*g[1];light=1+(light-1)*(1-m);tint*=1-m}
 const aa=Math.max(a,m);if(aa<.008)continue;const xq=clamp(j+dx*sx,0,CW-2),yq=clamp(i+dy*sy,0,CH-2),nearest=(Math.round(yq)*CW+Math.round(xq))*4;
 for(let z=0;z<3;z++){let sample=rgba(xq,yq,z);if(foamSharp>.03)sample=sample*(1-.34*foamSharp)+source[nearest+z]*(.34*foamSharp);d[k+z]=clamp(sample*light+tint*(z===0?2.5:z===1?6.0:9.5),0,255)}// Fully replace displaced pixels at each blossom; only the almost-zero-motion perimeter feathers.
 const coverage=p.fl>=0?smooth(m/.12):aa;d[k+3]=Math.round(255*coverage)}

 ctx.putImageData(frame,0,0,Math.floor(1100*sx),Math.floor(690*sy),CW-Math.floor(1100*sx),CH-Math.floor(690*sy));out.dataset.frames=String(++count);if(count===1||count%14===0)if(status)status.textContent='正式海浪與百合微風播放中 · '+Math.floor(t)+' 秒'}
if(img.complete&&img.naturalWidth)init();else img.addEventListener('load',init,{once:true});
})();
