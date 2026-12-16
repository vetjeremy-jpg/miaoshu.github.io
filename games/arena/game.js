'use strict';
const $=i=>document.getElementById(i),cv=$('arena'),c=cv.getContext('2d'),W=960,H=600, keys=new Set(), hold={fire:null,fireTwo:null}, opts={passive:false};
const clip=(v,l,h)=>Math.max(l,Math.min(h,v)), hypot=Math.hypot, make=(x,y,col)=>({x,y,col,vx:0,vy:0,hp:100,cool:0,dash:0,boost:0,fx:0,fy:0,face:0,flash:0});let a,b,shot,fx,time,orb,mode='',stage='menu',cursor=null,video=0,last=0,frame=0;
const sectors=[
 {name:'銀環外緣',blocks:[[279,142,78,137],[603,321,78,137],[423,256,114,88]],crop:[0,0,1],tint:'#13315233',tone:0},
 {name:'藍星軌道',blocks:[[265,330,115,95],[570,125,111,96],[449,246,80,97]],crop:[.98,.02,1.24],tint:'#21487f45',tone:1},
 {name:'赤月背面',blocks:[[235,145,98,103],[627,350,98,103],[385,279,134,87]],crop:[.02,.97,1.21],tint:'#75463040',tone:2}
];
let sector=0,blocks=sectors[0].blocks,paintNeeded=true,lastPaint=-Infinity;
const starfield=new Image();starfield.decoding='async';starfield.onload=()=>{paintNeeded=true;};starfield.src='./galaxy.webp';
const terrain=document.createElement('canvas');terrain.width=W;terrain.height=H;const map=terrain.getContext('2d');
let bakedFor=-1,artReady=false;
const mote=Array.from({length:72},(_,i)=>[(i*151.63)%W,(i*119.21)%H,1+(i%4)*.33,i%7]);
const steerControls=[...document.querySelectorAll('[data-steer]')];
const gold='#f9ca78',teal='#84e7d5', pad={x:0,y:0}, steering=new Map();
function init(){a=make(154,352,gold);b=make(806,248,teal);shot=[];fx=[];time=60;orb=0;b.face=Math.PI;pad.x=pad.y=0;cursor=null;hold.fire=hold.fireTwo=null;keys.clear();steering.clear();}
init(); const hint=s=>$('hint').textContent=s;
function updateHUD(){for(const [j,u] of [[1,a],[2,b]]){$('hp'+j).textContent=u.hp;$('bar'+j).style.width=u.hp+'%';}$('clock').textContent=Math.ceil(time)+' 秒';$('dash').textContent=a.dash>0?'突進 '+Math.ceil(a.dash)+' 秒':'突進';$('dash').disabled=stage!=='play'||mode==='two'||a.dash>0;$('fire').disabled=stage!=='play';$('fire-two').disabled=stage!=='play'||mode!=='two';$('pause').disabled=stage==='menu'||stage==='done';$('pause').setAttribute('aria-expanded',String(stage==='paused'));$('pause-panel').hidden=stage!=='paused';for(const control of steerControls){const disable=stage!=='play'||mode==='two';if(control.disabled!==disable)control.disabled=disable;if(disable&&control.classList.contains('down'))control.classList.remove('down');}}
function start(m){paintNeeded=true;$('sector-pick').hidden=true;init();mode=m;stage='play';$('fire').textContent=m==='two'?'金艇發射':'按住發射';$('fire-two').hidden=m!=='two';$('dash').hidden=m==='two';document.querySelector('.steering').hidden=m==='two';arenaSound.scene('play');$('overlay').hidden=true;$('pause').textContent='暫停';hint(m==='two'?'滑鼠按住「金艇發射」或「青艇發射」可連發。鍵盤：金艇 WASD／F／G；青艇方向鍵／K／L（移動／發射／突進）。':'按住下方方向鍵，或拖曳星空來移動金艇。按住「發射」會朝對手連發。');updateHUD();}
function pause(){paintNeeded=true;if(stage==='play'){stage='paused';arenaSound.scene('paused');keys.clear();steering.clear();hold.fire=hold.fireTwo=null;pad.x=pad.y=0;cursor=null;$('pause').textContent='繼續';hint('已暫停。')}else if(stage==='paused'){stage='play';arenaSound.scene('play');$('pause').textContent='暫停';hint('比賽繼續。');}updateHUD();}
function finish(){paintNeeded=true;$('sector-pick').hidden=false;stage='done';arenaSound.scene('done');$('overlay').hidden=false;$('title').textContent=a.hp===b.hp?'平手':a.hp>b.hp?'金艇勝出':'青艇勝出';$('intro').textContent='金艇 '+a.hp+' ／ 青艇 '+b.hp+' 護盾。再來一局？';$('help').textContent='';$('solo').textContent='再打一場（單人）';hint('本局結束。');updateHUD();}
function blocked(x,y,r=0){return x<30+r||x>W-30-r||y<29+r||y>H-29-r||blocks.some(([l,t,w,h])=>{const dx=x-clip(x,l,l+w),dy=y-clip(y,t,t+h);return dx*dx+dy*dy<=r*r;});}
function visible(u,v){const dx=v.x-u.x,dy=v.y-u.y,n=Math.ceil(hypot(dx,dy)/12);for(let i=1;i<n;i++)if(blocked(u.x+dx*i/n,u.y+dy*i/n))return false;return true;}
function particles(x,y,col,n){for(let i=0;i<n;i++){const q=Math.random()*6.28,s=22+85*Math.random();fx.push({x,y,vx:Math.cos(q)*s,vy:Math.sin(q)*s,life:.25+Math.random()*.28,col});}}
function pulse(u,v){if(u.cool>0)return;const q=Math.atan2(v.y-u.y,v.x-u.x);u.cool=.28;shot.push({x:u.x+Math.cos(q)*21,y:u.y+Math.sin(q)*21,dx:Math.cos(q)*490,dy:Math.sin(q)*490,u,v,life:1.55});particles(u.x,u.y,u.col,4);arenaSound.fx('shot',u===a,panAt(u.x));}
function dash(u,dx,dy){if(u.dash>0)return;const l=hypot(dx,dy);u.fx=l>.1?dx/l:Math.cos(u.face);u.fy=l>.1?dy/l:Math.sin(u.face);u.boost=.23;u.dash=3;particles(u.x,u.y,u.col,15);arenaSound.fx('boost',u===a,panAt(u.x));}
const panAt=x=>clip((x-W/2)/(W/2)*.95,-.9,.9);
const use=(right,left,down,up)=>[+keys.has(right)-keys.has(left),+keys.has(down)-keys.has(up)];
function control(u,v,dt,xy,fire,boost){let [x,y]=xy,l=hypot(x,y);if(l>1){x/=l;y/=l;}u.cool=Math.max(0,u.cool-dt);u.dash=Math.max(0,u.dash-dt);u.flash=Math.max(0,u.flash-dt);if(l>.12)u.face=Math.atan2(y,x);else if(fire)u.face=Math.atan2(v.y-u.y,v.x-u.x);
if(boost)dash(u,x,y);u.boost=Math.max(0,u.boost-dt);u.vx+=(x*191-u.vx)*Math.min(1,dt*9);u.vy+=(y*191-u.vy)*Math.min(1,dt*9);const vx=u.boost?u.fx*375:u.vx,vy=u.boost?u.fy*375:u.vy;
if(!blocked(u.x+vx*dt,u.y,17))u.x+=vx*dt;else{u.vx=0;u.boost=0;}
if(!blocked(u.x,u.y+vy*dt,17))u.y+=vy*dt;else{u.vy=0;u.boost=0;}
if(fire)pulse(u,v);}
function tick(dt){time=Math.max(0,time-dt);orb=Math.max(0,orb-dt);const m=use('KeyD','KeyA','KeyS','KeyW'), n=use('ArrowRight','ArrowLeft','ArrowDown','ArrowUp');let sx=0,sy=0;for(const v of steering.values()){sx+=v[0];sy+=v[1];}
if(mode==='two'){control(a,b,dt,m,hold.fire!==null||keys.has('KeyF'),keys.has('KeyG'));control(b,a,dt,n,hold.fireTwo!==null||keys.has('KeyK'),keys.has('KeyL'));}
else{control(a,b,dt,[m[0]+n[0]+pad.x+sx,m[1]+n[1]+pad.y+sy],hold.fire!==null||keys.has('Space'),keys.has('ShiftLeft')||keys.has('ShiftRight'));
const clear=visible(b,a),dx=a.x-b.x,dy=a.y-b.y,dist=Math.max(1,hypot(dx,dy));let q=clear?Math.atan2(dy,dx)+(dist<195?2.27:dist>395?.45:1.6)*Math.sign(Math.sin(time*.45)||1):Math.atan2(dy,dx);
for(const k of [0,.55,-.55,1.1,-1.1,1.65,-1.65,2.2,-2.2,Math.PI]){if(!blocked(b.x+Math.cos(q+k)*82,b.y+Math.sin(q+k)*82,19)){q+=k;break;}}
control(b,a,dt,[Math.cos(q)*.86,Math.sin(q)*.86],clear&&dist<520&&Math.sin(time*3.6)>.03,false);}
for(const u of [a,b])if(!orb&&u.hp<100&&hypot(u.x-480,u.y-134)<28){u.hp=Math.min(100,u.hp+20);orb=9;particles(480,134,u.col,24);arenaSound.fx('shield',u===a,panAt(u.x));}
shot=shot.filter(o=>{const px=o.x,py=o.y;o.x+=o.dx*dt;o.y+=o.dy*dt;o.life-=dt;if(o.life<=0||blocked(o.x,o.y,2)){particles(px,py,o.u.col,4);return false;}if(hypot(o.x-o.v.x,o.y-o.v.y)<21){const intact=o.v.hp>0;o.v.hp=Math.max(0,o.v.hp-11);o.v.flash=.15;particles(o.x,o.y,o.u.col,12);if(intact)arenaSound.fx(o.v.hp?(o.v===a?'hitSelf':'hit'):'explode',o.u===a,panAt(o.v.x));return false;}return true;});
arenaSound.drive(hypot(a.vx,a.vy),a.boost>0);
fx=fx.filter(f=>{f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;return f.life>0;});if(!a.hp||!b.hp||!time)finish();else updateHUD();}
function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
// Bake both tiny hulls once. Runtime only rotates a bitmap plus an animated engine wake.
function bakeHull(kind){
 const out=document.createElement('canvas'), d=out.getContext('2d');out.width=160;out.height=112;d.scale(2,2);d.translate(40,28);
 const gold=kind===0, glint=gold?'#ffdb96':'#afeee8', mid=gold?'#a96d42':'#4c8eab', deep=gold?'#482c26':'#213c5b', core=gold?'#fff1bf':'#ddfffc';
 const path=(points,fill,edge,width=.65)=>{d.beginPath();for(let i=0;i<points.length;i++)d[i?'lineTo':'moveTo'](...points[i]);d.closePath();d.fillStyle=fill;d.fill();if(edge){d.strokeStyle=edge;d.lineWidth=width;d.stroke();}};
 const line=(coords,col,width=.55)=>{d.beginPath();for(let i=0;i<coords.length;i++)d[i?'lineTo':'moveTo'](...coords[i]);d.strokeStyle=col;d.lineWidth=width;d.stroke();};
 const ramp=(a,b,x,y,stops)=>{const g=d.createLinearGradient(a,b,x,y);for(const [k,c] of stops)g.addColorStop(k,c);return g;};
 // Atlas only: offset thickness and directional metal highlights, not live blur.
 const hull=gold?[[22,0],[15,-3],[5,-5],[-12,-15],[-16,-14],[-12,-7],[-18,-4],[-20,1],[-17,5],[-10,7],[-13,14],[-9,15],[6,7],[16,4]]:[[19,0],[14,-6],[7,-9],[-9,-15],[-17,-14],[-17,-10],[-10,-5],[-19,-4],[-19,4],[-10,5],[-17,10],[-17,14],[-9,15],[7,9],[14,6]];
 d.save();d.translate(-1.2,2.4);path(hull,'#101520','#060c17',1);d.restore();
 const shell=ramp(-3,-16,4,17,[[0,glint],[.17,mid],[.45,deep],[.57,mid],[.74,deep],[1,'#172331']]);
 path(hull,shell,'#0c1e2f',.9);
 for(const sign of [-1,1]){
  const Y=v=>v*sign;
  const wing=gold?[[1,Y(3)],[-11,Y(13)],[-14,Y(13)],[-10,Y(6)],[-2,Y(2)]]:[[7,Y(6)],[-7,Y(12)],[-15,Y(13)],[-15,Y(11)],[-8,Y(7)],[-4,Y(5)]];
  path(wing,ramp(-14,Y(13),9,Y(3),[[0,sign<0?glint:deep],[.45,mid],[1,deep]]),'#1e2932',.6);
  line([wing[0],wing[1],wing[2]],sign<0?glint:'#b4bbc17a',.63);
  line([[-11,Y(10)],[-8,Y(8)],[-4,Y(6)]],'#152b3b91');
  line([[-11,Y(9)],[-9,Y(7.8)]],glint,.45);
  if(!gold){
   // Raised outboard nacelles: lower cast rim, cylindrical reflection and recessed vents.
   const yy=Y(9.5);
   const pod=[[-17,yy-1.6],[-13,yy-2.4],[-4,yy-1.7],[-2.8,yy-.65],[-4,yy+1.35],[-15,yy+2.15],[-17.4,yy+1.45]];
   d.save();d.translate(-.35,1.05);path(pod,'#142533','#111d2d',.44);d.restore();
   path(pod,ramp(0,yy-2.6,0,yy+2.6,[[0,'#93b4bf'],[.19,'#314c61'],[.38,'#759eac'],[.65,'#36536a'],[1,'#172c43']]),'#142638',.55);
   line([[-15.5,yy-1.5],[-11,yy-1.9],[-6,yy-1.24]],'#d6f7f3ac',.52);
   for(let k=0;k<4;k++){d.fillStyle='#132535d6';d.fillRect(-12.7+k*1.18,yy-.37,.62,1.13);}
   line([[-16.72,yy-1.30],[-17.11,yy+1.17]],core,.77);
  }else{
   // Swept titanium wing cap and a narrow line of bolts across the raised repair panel.
   const cap=[[-12,Y(12.72)],[-5.4,Y(7.1)],[1.8,Y(4.1)],[-4.6,Y(5.7)],[-11.3,Y(11.25)],[-13.3,Y(12)]];
   path(cap,ramp(0,Y(12),2,Y(4),[[0,sign<0?'#c19268':'#5a3e37'],[.38,mid],[1,deep]]),'#221f22',.35);
   for(let k=0;k<6;k++){
    const bolt=k/5;d.fillStyle=k%2?'#342522aa':'#e0c4a18c';d.fillRect(-11+bolt*9,Y(10.5-bolt*5.3),.48,.48);
   }
  }
  for(let j=0;j<3;j++){d.fillStyle=sign<0?glint:'#81949b';d.fillRect(-10+j*2,Y(7)-.25,.7,.5);}
 }
 const keel=gold?[[22,0],[11,-3.8],[2,-5],[-7,-4.8],[-16,-2.7],[-18,0],[-16,2.9],[-5,5.1],[3,5.7],[11,3.6]]:[[18,0],[11,-4.4],[2,-5.2],[-9,-4],[-17,-3],[-17,3],[-9,4],[2,5.2],[11,4.4]];
 path(keel,ramp(-8,-5,3,6,[[0,glint],[.35,mid],[.55,'#64757d'],[.74,deep],[1,'#253e4c']]),'#122631',.72);
 line([[20,-.5],[11,-2.5],[6,-3.6]],glint,.54);
 line([[16,1.4],[12,2.5],[7,3.3]],'#162832',.65);
 const spine=gold?[[14,0],[8,-1.7],[-5,-2.35],[-10,-1.55],[-11,0],[-7,1.8],[9,2.4]]:[[13,0],[7,-1.8],[-5,-2.8],[-12,-2],[-12,2.3],[-3,3],[7,2.6]];
 d.save();d.translate(-.2,.9);path(spine,'#13232bb0');d.restore();
 path(spine,ramp(0,-4,0,4,[[0,'#bbc5b3'],[.36,gold?'#b98354':'#617e93'],[.47,'#566571'],[.75,'#28323d'],[1,'#13242d']]),'#122631',.44);
 for(let j=0;j<5;j++){d.fillStyle=j%2?'#e8d2a087':'#20303ba0';d.fillRect(-10+j*.8,1.85,.48,.38);}

 const canopy=gold?[[9,-.6],[5,-3],[-.8,-3.7],[-6,-2.4],[-7,-.3],[-5,2.1],[1,3.2],[5,2.3]]:[[8,0],[3,-3],[-6,-3.2],[-9,-1.6],[-8,1.7],[-3,2.9],[3,2.5]];
 path(canopy,ramp(-4,-4,2,3,[[0,'#26363f'],[.34,'#9db8be'],[.50,'#547687'],[.64,'#294451'],[1,'#142132']]),'#15232d',.8);
 line([[-5,-2],[1,-2.8],[4,-1.9]],'#eefff9b0',.55);
 line([[3,-2.7],[3.65,-.5],[3.2,2]],'#dce5d57d',.40);
 line([[-4.9,-2.7],[-5.4,-1.2],[-5.25,.5]],'#344956',.67);
 if(gold){path([[-13,-3],[-17,-4.1],[-19,-2.2],[-19,2.2],[-17,4],[-13,3]],'#2b3333','#101f2a');line([[-18,-2],[-18,2]],core,1.02);}
 else {line([[-16,-2.6],[-16,2.6]],'#90d9d0ab',.6);}
 return out;
}
const hulls=[bakeHull(0),bakeHull(1)];
function bakeExhaust(kind){
 const out=document.createElement('canvas'),d=out.getContext('2d');out.width=96;out.height=24;
 const warm=kind===0,glow=d.createLinearGradient(0,0,96,0);
 glow.addColorStop(0,'#00000000');glow.addColorStop(.40,warm?'#ec8d4f28':'#4d9deb24');glow.addColorStop(.72,warm?'#fdb67386':'#6eeade88');glow.addColorStop(1,warm?'#fff0b8db':'#dffff6e6');
 d.fillStyle=glow;d.beginPath();d.moveTo(0,12);d.bezierCurveTo(37,11,77,3,95,4);d.lineTo(95,20);d.bezierCurveTo(71,21,36,14,0,12);d.fill();
 d.globalAlpha=.88;d.beginPath();d.moveTo(18,12);d.quadraticCurveTo(61,8,96,9);d.lineTo(96,15);d.quadraticCurveTo(63,16,18,12);d.fill();return out;
}
const exhausts=[bakeExhaust(0),bakeExhaust(1)];
function drawHull(u,hull){
 c.save();c.translate(u.x,u.y);c.rotate(u.face);
 if(hypot(u.vx,u.vy)>12||u.boost){
  const trail=(u.boost?35:16)+Math.sin(video*.024)*2.0,twin=hull===hulls[1],w=twin?4.9:7.1;
  c.globalAlpha=u.boost?.98:.82;
  c.drawImage(exhausts[+twin],-17-trail,(twin?-9.75:0)-w/2,trail+1,w);
  if(twin)c.drawImage(exhausts[1],-17-trail,9.75-w/2,trail+1,w);
  c.globalAlpha=1;
 }
 c.drawImage(hull,-40,-28,80,56);
 if(u.flash){
  c.strokeStyle='#fff6e8';c.lineWidth=1.35;c.globalAlpha=.76;c.beginPath();c.ellipse(0,0,24,17.2,0,0,Math.PI*2);c.stroke();
 }
 c.restore();
}
function createScenery(){
 bakedFor=sector;artReady=starfield.complete&&starfield.naturalWidth>0;
 map.setTransform(1,0,0,1,0,0);map.globalAlpha=1;
 const g=map.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0f1b31');g.addColorStop(1,'#080d19');map.fillStyle=g;map.fillRect(0,0,W,H);
 if(artReady){
  const im=starfield,ar=W/H;let sw=im.naturalWidth,sh=sw/ar;if(sh>im.naturalHeight){sh=im.naturalHeight;sw=sh*ar;}
  const [x,y,zoom]=sectors[sector].crop;sw/=zoom;sh/=zoom;
  const xx=(im.naturalWidth-sw)*x, yy=(im.naturalHeight-sh)*y;
  if(sector===2){map.save();map.translate(W,0);map.scale(-1,1);}
  map.drawImage(im,xx,yy,sw,sh,0,0,W,H);if(sector===2)map.restore();
 }
 map.fillStyle=sectors[sector].tint;map.fillRect(0,0,W,H);
 for(const [x,y,r,k] of mote){map.fillStyle=k===0?'#e9e4c991':'#a0c6e05b';map.fillRect(x,y,r,r);}
 const v=map.createRadialGradient(W*.52,H*.51,90,W*.51,H*.50,W*.59);v.addColorStop(0,'#09132535');v.addColorStop(.55,'#10142811');v.addColorStop(1,'#03071179');map.fillStyle=v;map.fillRect(0,0,W,H);
 for(const [x,y,w,h] of blocks)asteroid(map,x,y,w,h);
}
function asteroid(m,x,y,w,h){
 const N=12,P=[],seed=x+y*7;
 for(let i=0;i<N;i++){
  const t=i/N*Math.PI*2,k=.79+.17*Math.sin(seed+i*71.3)**2,dx=Math.cos(t),dy=Math.sin(t);
  P.push([x+w/2+w*.49*dx*k,y+h/2+h*.49*dy*k]);
 }
 function shape(p,fill){
  m.beginPath();m.moveTo(...p[0]);for(let i=1;i<p.length;i++)m.lineTo(...p[i]);m.closePath();m.fillStyle=fill;m.fill();
 }
 const b=m.createLinearGradient(x,y,x+w,y+h);b.addColorStop(0,'#929991');b.addColorStop(.29,'#5f6870');b.addColorStop(1,'#1e252c');
 shape(P.map(([u,v])=>[u+5,v+8]),'#030712a0');shape(P,b);
 const center=[x+w*.47,y+h*.43];
 for(let i=0;i<N;i++)shape([P[i],P[(i+1)%N],center],i<5?'#10182430':i%2?'#d3d8bc21':'#e2efeb0e');
 m.save();m.beginPath();m.moveTo(...P[0]);for(let i=1;i<N;i++)m.lineTo(...P[i]);m.closePath();m.clip();
 for(let i=0;i<95;i++){
  const X=x+w*(.05+(i*47.38%101)/112),Y=y+h*(.05+(i*29.76%101)/112),r=.35+(i%11)*.16;
  m.fillStyle=i%3===0?'#d3d8c52a':'#0c111c57';m.fillRect(X,Y,r*1.6,r*.8);
 }
 for(let i=0;i<5;i++){
  const X=x+w*(.2+i*.126),Y=y+h*(.25+(i*47.3%38)/100),R=2+(i*7%8)*.65;
  const pit=m.createRadialGradient(X+R*.2,Y+R*.1,0,X,Y,R);
  pit.addColorStop(0,'#10202a93');pit.addColorStop(.7,'#20283080');pit.addColorStop(.84,'#bdc8b842');pit.addColorStop(1,'#acb0b100');
  m.fillStyle=pit;m.fillRect(X-R,Y-R,R*2,R*2);
  }
 m.restore();
 m.save();m.strokeStyle='#b7c2ce21';m.setLineDash([2,7]);m.lineWidth=1;m.strokeRect(x,y,w,h);m.restore();
}
function draw(){
 if(bakedFor!==sector||artReady!==(starfield.complete&&starfield.naturalWidth>0))createScenery();
 c.drawImage(terrain,0,0);
 c.strokeStyle='#acc5d746';c.lineWidth=1;c.strokeRect(29,29,W-58,H-58);
 if(stage==='play')for(let i=0;i<mote.length;i+=8){const [x,y,r]=mote[i];const q=(video*.014+x)%W;c.fillStyle='#a7c8ef49';c.fillRect(q,y,r,r);}
if(!orb){c.save();c.translate(480,134);c.rotate(video*.001);c.strokeStyle='#b7e99e';c.setLineDash([8,9]);c.beginPath();c.arc(0,0,19,0,Math.PI*2);c.stroke();c.setLineDash([]);circle(0,0,6,'#d5f6a8');c.restore();}
for(const o of shot){c.strokeStyle=o.u.col;c.lineWidth=4;c.beginPath();c.moveTo(o.x-o.dx*.042,o.y-o.dy*.042);c.lineTo(o.x,o.y);c.stroke();circle(o.x,o.y,3,'#fff9d4');}
for(const f of fx){c.globalAlpha=Math.min(1,f.life*3);circle(f.x,f.y,2,f.col);}c.globalAlpha=1;
drawHull(a,hulls[0]);drawHull(b,hulls[1]);
if(cursor!==null){c.strokeStyle='#e4be7f91';c.lineWidth=2;c.beginPath();c.arc(cursor.x,cursor.y,27,0,6.28);c.stroke();circle(cursor.x+pad.x*19,cursor.y+pad.y*19,7,'#e4be7f9a');}}
function loop(t){const dt=last?Math.min(.045,(t-last)/1000):0;last=t;if(stage==='play'){video+=dt*1000;tick(dt);}if(paintNeeded||stage==='play'&&t-lastPaint>=30){paintNeeded=false;lastPaint=t;draw();}frame=requestAnimationFrame(loop);}frame=requestAnimationFrame(loop);
function point(e){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};}
cv.addEventListener('pointerdown',e=>{if(stage!=='play'||mode!=='solo'||cursor)return;cursor={...point(e),id:e.pointerId};cv.setPointerCapture(e.pointerId);});
cv.addEventListener('pointermove',e=>{if(cursor?.id!==e.pointerId)return;const q=point(e);pad.x=clip((q.x-cursor.x)/36,-1,1);pad.y=clip((q.y-cursor.y)/36,-1,1);});
for(const type of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(type,e=>{if(cursor?.id===e.pointerId){cursor=null;pad.x=pad.y=0;}});
for(const [el,key,second] of [[$('fire'),'fire',false],[$('fire-two'),'fireTwo',true]]){
 const allowed=()=>stage==='play'&&(!second||mode==='two');
 const oneShot=()=>second?pulse(b,a):pulse(a,b);
 el.addEventListener('pointerdown',e=>{
  if(!allowed()||e.button!==0||hold[key]!==null)return;
  e.preventDefault();hold[key]=e.pointerId;el.setPointerCapture(e.pointerId);oneShot();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(hold[key]===e.pointerId)hold[key]=null;});
 el.addEventListener('click',e=>{if(e.detail===0&&allowed())oneShot();});
}
for(const el of steerControls){
 const v=el.dataset.steer.split(',').map(Number);
 el.addEventListener('pointerdown',e=>{if(stage!=='play'||mode!=='solo')return;e.preventDefault();el.setPointerCapture(e.pointerId);steering.set(e.pointerId,v);el.classList.add('down');});
 const end=e=>{steering.delete(e.pointerId);el.classList.remove('down');};
 for(const t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,end);
 el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(stage==='play'&&mode==='solo'){steering.set(el,v);el.classList.add('down');}}});
 const clear=()=>{steering.delete(el);el.classList.remove('down');};
 el.addEventListener('keyup',clear);el.addEventListener('blur',clear);
}
$('dash').onclick=()=>{if(stage==='play'&&mode==='solo')dash(a,pad.x||a.vx,pad.y||a.vy);};$('pause').onclick=pause;$('resume-match').onclick=()=>{pause();$('pause').focus({preventScroll:true});};$('solo').onclick=()=>start('solo');$('two').onclick=()=>start('two');
document.addEventListener('keydown',e=>{if(e.code==='Escape'){if(!e.repeat)pause();return;}if(stage!=='play'||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLButtonElement&&e.code==='Space')return;if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();keys.add(e.code);},opts);
for(const el of document.querySelectorAll('[data-sector]'))el.addEventListener('click',()=>{
 if(stage==='play'||stage==='paused')return;
 sector=+el.dataset.sector;blocks=sectors[sector].blocks;paintNeeded=true;
 for(const pick of document.querySelectorAll('[data-sector]'))pick.setAttribute('aria-pressed',String(pick===el));
 $('sector-name').textContent=sectors[sector].name;
});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{if(stage==='play')pause();});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&stage==='play')pause();});updateHUD();
