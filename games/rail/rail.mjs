import {GUIDE_KEY,HOLD_MS,step} from './rail-guide.mjs';
import {drawStation,drawTrain} from './rail-art.mjs?v=modern2';
import {levels,create,press,release,tick} from './rail-model.mjs';
const $=id=>document.getElementById(id), pads=[...document.querySelectorAll('[data-pad]')], c=$('scene'), x=c.getContext('2d'), reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let lastPaint=-Infinity;
const station=document.createElement("canvas");let artW=0,artH=0;
const view=c.parentElement, el=()=>performance.now(), visible=1450, gate=.23, slope=.74;
let storage={best:0,fast:false};try{storage={...storage,...JSON.parse(localStorage.getItem('moonlit-rail-console-v2')||'{}')}}catch{}
let g=null, t0=0, frameId=0, paused=null, sounds=false, ctx, photo=0, active=new Map(), nodes=new Map(), pulses=[null,null], nextSignal=0;
const now=()=>paused??Math.max(0,el()-t0);
const noteX=(t,n)=>gate+(n-t)*slope/visible;
// Short signal bells and a separate, much quieter wheel/rail bed.
const railCues={
 signal:[[523,.116,.13],[784,.021,.1]],
 hit:[[659,.154,.17],[988,.026,.14]],
 hold:[[392,.125,.23],[587,.032,.21]],
 miss:[[293,.108,.15],[196,.034,.13]]
};
function sound(kind,lane=0){
 const tones=railCues[kind];
 if(!tones||!sounds||ctx?.state!=='running'||document.hidden)return;
 const t=ctx.currentTime;
 for(const [hz,peak,tail] of tones){
  const o=ctx.createOscillator(),v=ctx.createGain();
  o.type='sine';o.frequency.value=hz*(lane&&kind!=='miss'?1.122:1);
  const delay=kind==='hit'&&hz>900?.032:0,at=t+delay;
  v.gain.setValueAtTime(0,at);v.gain.linearRampToValueAtTime(peak,at+.009);
  v.gain.exponentialRampToValueAtTime(.0004,at+tail);
  o.connect(v);v.connect(ctx.destination);o.start(at);o.stop(at+tail+.02);
  o.onended=()=>{o.disconnect();v.disconnect();};
 }
}
// A seamless four-second synthesized loop: wheel flange texture plus soft rail joints.
let rolling=null,rollSample=null;
function makeRollSample(){
 const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,rate*4,rate),data=buffer.getChannelData(0);
 let seed=428161;const noise=new Float32Array(data.length);
 for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed/2147483648-1;}
 for(let i=0;i<data.length;i++){
  const t=i/rate,n=noise[i],smooth=(n+noise[(i+data.length-1)%data.length]+noise[(i+data.length-2)%data.length])/3;
  const p=(t*3)%1, joints=Math.exp(-34*p)+.57*Math.exp(-37*((p+.63)%1));
  const body=Math.sin(2*Math.PI*82*t)*.17+Math.sin(2*Math.PI*164*t)*.12+Math.sin(2*Math.PI*246*t)*.048;
  data[i]=body*(.80+.15*Math.cos(2*Math.PI*3*t))+.095*smooth+joints*(smooth*.29+Math.sin(2*Math.PI*335*t)*.075);
 }
 return buffer;
}
function stopRoll(immediate=false){
 if(!rolling)return;
 const {src,vol}=rolling;rolling=null;
 try{
  if(immediate||ctx.state!=='running'||document.hidden){src.stop();return;}
  const t=ctx.currentTime;vol.gain.cancelScheduledValues(t);
  vol.gain.setTargetAtTime(.0001,t,.023);src.stop(t+.115);
 }catch{}
}
function syncRoll(t){
 if(!g||g.done||paused!==null||document.hidden||!sounds||ctx?.state!=='running'){stopRoll();return;}
 const w=view.clientWidth;
 // Use the same culling geometry as paintRail: no motor sound when no train is on screen.
 let level=0;
 if(w>0)for(const n of g.notes){
  const percent=noteX(t,n.at),start=percent*w;
  const width=n.hold?(noteX(t,n.end)-percent)*w+20:Math.max(48,w*.12);
  if(start>w+30||start+width< -30)continue;
  // Rise as each train nears the gold line, then recede as it rolls out.
  const distance=(percent-gate)/(percent>gate?.39:.21);
  level=Math.max(level,.085*Math.exp(-distance*distance));
 }
 if(level<.002){stopRoll();return;}
 if(rolling){
  if(Math.abs(rolling.level-level)>=.0015){
   const t=ctx.currentTime;
   rolling.vol.gain.cancelScheduledValues(t);
   rolling.vol.gain.setTargetAtTime(level,t,.057);
   rolling.level=level;
  }
  return;
 }
 const src=ctx.createBufferSource(),high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter(),vol=ctx.createGain(),at=ctx.currentTime;
 src.buffer=rollSample??=makeRollSample();src.loop=true;src.playbackRate.value=[.86,1,1.22][g.level];
 high.type='highpass';high.frequency.value=93;low.type='lowpass';low.frequency.value=1150;
 vol.gain.setValueAtTime(.0001,at);vol.gain.setTargetAtTime(level,at,.055);
 src.connect(high);high.connect(low);low.connect(vol);vol.connect(ctx.destination);
 src.onended=()=>{if(rolling?.src===src)rolling=null;for(const n of [src,high,low,vol])n.disconnect();};
 rolling={src,vol,level};src.start(at);
}
function status(s){$('message').textContent=s}
function updates(){
 $('count').textContent=g.handled+' / '+g.notes.length;$('score').textContent=g.score;$('combo').textContent=g.combo;$('exact').textContent=g.perfect;$('best').textContent=storage.best;$('progress').style.width=(100*g.handled/g.notes.length)+'%';
}
function setMode(run){
 for(const id of ['try','slow','assist','guide-replay'])$(id).disabled=run;
 $('fast').disabled=run||!storage.fast;$('fast').textContent=storage.fast?'接北岸快車':'北岸快車・接到 10／14 開放';
 $('pause').disabled=!run;
 pads.forEach(b=>{b.disabled=!run;b.classList.remove('down')});
 active.clear();
 $('state').parentNode.parentNode.classList.toggle('live',run);
}
function event(a){
 if(!a)return;
 status(a.msg);
 if(a.ok||a.ok===false||a.hold){
  pulses[a.lane]={birth:el(),color:a.ok===false?'#e7957666':a.lane?'#8fead66d':'#e9bf6377'};
  sound(a.ok===false?'miss':a.hold?'hold':'hit',a.lane);
 }
}
let guideState=null,guideTimer=0,guideInput=null;
const guidePanel=$('rail-guide'),guideLayer=$('guide-layer');
function guidePaint(){
 const on=guideState!==null,end=guideState==='complete',tap=guideState==='tap';
 guidePanel.hidden=!on;guideLayer.hidden=!on||end;
 if(!on)return;
 guidePanel.dataset.phase=guideState;guideLayer.dataset.phase=guideState;
 $('guide-step').textContent=end?'✓':tap?'1 / 2':'2 / 2';
 $('guide-stop').textContent=tap?'●':'■';
 $('guide-label').textContent=end?'接到了！':tap?'● 點一下月臺':guideState==='release'?'✓ 現在放開':guideState==='holding'?'繼續按住，等車尾過線':'■ 按住側線';
 $('guide-start').hidden=!end;$('guide-skip').hidden=end;
 pads.forEach((b,i)=>{b.disabled=end;b.classList.toggle('guide-target',!end&&i===(tap?0:1));b.classList.toggle('down',i===1&&(guideState==='holding'||guideState==='release'));});
 $('try').disabled=false;
}
function guideEvent(lane,source,down){
 if(guideState===null)return false;
 if(!down&&guideInput!==source)return true;
 if(down&&guideInput!==null)return true;
 const event=(lane===0?'left':'right')+(down?'-down':'-up'),before=guideState;
 const next=step(before,event);
 if(next===before)return true;
 guideState=next;
 if(next==='holding'){
  guideInput=source;guideTimer=setTimeout(()=>{guideState=step(guideState,'hold-complete');guidePaint();},HOLD_MS);
 }else if(!down){clearTimeout(guideTimer);guideInput=null;}
 if(next==='complete'){
  sound('hit',1);try{localStorage.setItem(GUIDE_KEY,'1')}catch{}
 }
 if(next==='hold'&&down)sound('hit',0);
 guidePaint();if(next==='complete')$('guide-start').focus({preventScroll:true});
 return true;
}
function cancelGuideHold(){
 if(guideState!=='holding'&&guideState!=='release')return;
 clearTimeout(guideTimer);guideInput=null;guideState=step(guideState,'cancel');guidePaint();
}
function closeGuide(save=true){
 if(guideState===null)return;
 cancelGuideHold();guideState=null;guideInput=null;guidePaint();
 pads.forEach(b=>b.classList.remove('guide-target','down'));
 if(save)try{localStorage.setItem(GUIDE_KEY,'1')}catch{}
}
function openGuide(){
 if(g&&!g.done)return;
 g=null;paused=null;nodes.clear();$('signals').replaceChildren();$('result').hidden=true;
 guideState='tap';guideInput=null;guidePaint();status('照亮起的按鈕做一次，不計分。');render(0);
}
$('guide-start').onclick=()=>$('try').click();
$('guide-skip').onclick=()=>{closeGuide();setMode(false);$('try').focus();status('準備好了就選「試接一班」。');};
$('guide-replay').onclick=()=>{void enableRailSound();openGuide();guidePanel.scrollIntoView({block:'nearest'});};
function drive(){
 if(!g||g.done||paused!==null)return;
 const t=now();
 // Chart times include half-beats and other fractions. The cue follows the
 // actual light crossing the gold line, not a separate fixed-speed click.
 while(nextSignal<g.notes.length&&g.notes[nextSignal].at<=t){
  const n=g.notes[nextSignal++];
  if(n.status==='wait'&&t-n.at<115)sound('signal',n.lane);
 }
 syncRoll(t);
 tick(g,t).forEach(event);updates();
 if(t-lastPaint>=30){lastPaint=t;render(t)}
 if(g.done){finish();return;}
 frameId=requestAnimationFrame(drive);
}
function start(level){
 stopRoll();closeGuide();cancelAnimationFrame(frameId);g=create(level,$('assist').getAttribute('aria-pressed')==='true');t0=el();nextSignal=0;paused=null;$('veil').hidden=true;
 void enableRailSound(true);
 lastPaint=-Infinity;nodes.clear();$('signals').replaceChildren();pulses=[null,null];setMode(true);$('result').hidden=true;$('state').textContent=levels[level].name;
 status('燈進金線時再按：短號點一下，長號按住。');updates();render(0);frameId=requestAnimationFrame(drive);
}
function finish(){
 stopRoll();
 if(g.level>0&&g.score>storage.best)storage.best=g.score;
 const pct=g.hits/g.notes.length;
 if(g.level===1&&pct>=.65)storage.fast=true;
 try{localStorage.setItem('moonlit-rail-console-v2',JSON.stringify(storage))}catch{}
 setMode(false);updates();
 $('state').textContent='末班已離站';status('這一班收車。下方是交班紀錄。');
 $('result').hidden=false;$('outcome').textContent=pct>=.85?'末班車準時離站':pct>=.6?'末班車收到了大部分燈號':'下一班再練一次';
 const drift=g.drifts.length?Math.round(g.drifts.reduce((a,b)=>a+b,0)/g.drifts.length):null;
 $('detail').textContent='接到 '+g.hits+'／'+g.notes.length+' 盞・最長連接 '+g.bestCombo+' 盞'+(drift!==null?'・平均誤差 '+drift+' 毫秒':'')+'。'+(g.level===0?'下一班可以試雨夜慢車。':g.level===1&&storage.fast?'北岸快車開放。':'');
 $('outcome').focus({preventScroll:true});
}
function pauseGame(){
 if(!g||g.done||paused!==null)return;paused=now();cancelAnimationFrame(frameId);stopRoll();
 for (const [lane] of active){ pads[lane].classList.remove('down');const n=g.states[lane];if(n){n.status='wait';n.at=paused;n.end=Math.max(n.end,paused+230);g.states[lane]=null;} }
 active.clear();render(paused);$('veil').hidden=false;$('resume').focus({preventScroll:true});
}
function resume(){if(paused===null)return;void enableRailSound();t0=el()-paused;paused=null;$('veil').hidden=true;$('pause').focus({preventScroll:true});frameId=requestAnimationFrame(drive)}
function down(lane,source){if(guideState!==null&&ctx?.state!=='running')void enableRailSound();if(guideEvent(lane,source,true))return;if(!g||g.done||paused!==null||active.has(lane))return;active.set(lane,source);pads[lane].classList.add('down');event(press(g,lane,now()));updates();if(g.done){cancelAnimationFrame(frameId);render(now());finish();}}
function up(lane,source){if(guideEvent(lane,source,false))return;if(active.get(lane)!==source)return;active.delete(lane);pads[lane].classList.remove('down');if(!g||g.done||paused!==null)return;event(release(g,lane,now()));updates();if(g.done){cancelAnimationFrame(frameId);render(now());finish();}}
for(const [i,b] of pads.entries()){
 b.addEventListener('pointerdown',e=>{e.preventDefault();if(b.disabled)return;b.setPointerCapture(e.pointerId);down(i,e.pointerId);});
 const clear=e=>up(i,e.pointerId),cancel=e=>{if(guideInput===e.pointerId)cancelGuideHold();else clear(e);};b.addEventListener('pointerup',clear);b.addEventListener('pointercancel',cancel);b.addEventListener('lostpointercapture',cancel);
 b.addEventListener('click',e=>{if(e.detail===0&&!active.has(i)){down(i,'access');up(i,'access');}});
}
const keyLane=e=>['f','arrowleft'].includes(e.key.toLowerCase())?0:['j','arrowright'].includes(e.key.toLowerCase())?1:-1;
addEventListener('keydown',e=>{if(e.altKey||e.metaKey||e.ctrlKey)return;const l=keyLane(e);if(guideState!==null){if(l>=0){e.preventDefault();if(!e.repeat)down(l,'key');}return;}if(!g||g.done)return;if(e.key==='Escape'){e.preventDefault();if(paused===null)pauseGame();else resume();return;}if(l>=0&&paused===null){e.preventDefault();if(!e.repeat)down(l,'key');}});
addEventListener('keyup',e=>{const l=keyLane(e);if(l>=0)up(l,'key');});addEventListener('blur',()=>{cancelGuideHold();pauseGame();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelGuideHold();pauseGame()}});
$('try').onclick=()=>start(0);$('slow').onclick=()=>start(1);$('fast').onclick=()=>start(2);$('retry').onclick=()=>start(g.level);
$('pause').onclick=pauseGame;$('resume').onclick=resume;
$('assist').onclick=()=>{let on=$('assist').getAttribute('aria-pressed')!=='true';$('assist').setAttribute('aria-pressed',String(on));$('assist').textContent='容錯輔助：'+(on?'開':'關')};
let soundRequest=0;
async function enableRailSound(chime=false){
 const request=++soundRequest;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  ctx??=new Audio();if(ctx.state!=='running')await ctx.resume();
  if(request!==soundRequest||document.hidden)return;sounds=ctx.state==='running';if(sounds&&chime)sound('hit');if(sounds&&g&&!g.done&&paused===null)syncRoll(now());
 }catch{if(request===soundRequest)sounds=false;}
}
document.addEventListener('click',()=>{if(g&&!g.done&&paused===null&&ctx?.state!=='running')void enableRailSound();},{capture:true});
window.addEventListener('pagehide',()=>{soundRequest++;sounds=false;stopRoll(true);void ctx?.suspend().catch(()=>{});});

function render(time){
 const w=view.clientWidth,h=view.clientHeight, d=Math.min(1.5,devicePixelRatio||1);
 if(w<1||h<1)return;
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d);}
 x.setTransform(d,0,0,d,0,0);
 const fill=(col,X,Y,a,b)=>{x.fillStyle=col;x.fillRect(X,Y,a,b)}, line=(col,x0,y0,x1,y1)=>{x.strokeStyle=col;x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke()};
 const W=Math.max(1,Math.round(w)),H=Math.max(1,Math.round(h));
 if(artW!==W||artH!==H){
  artW=station.width=W;artH=station.height=H;drawStation(station.getContext('2d'),W,H);
 }
 x.drawImage(station,0,0,w,h);
 const paintRail=(n)=>{
  const percent=noteX(time,n.at),tail=noteX(time,n.end),tw=n.hold?(tail-percent)*w+20:Math.max(48,w*.12),start=percent*w;
  if(start<=w+30&&start+tw>=-30)drawTrain(x,start,h*(n.lane?.73:.47),tw,h*(n.lane?.159:.138),n.lane);
 };
 if(g)for(const n of g.notes)paintRail(n);
 else {x.save();x.globalAlpha=.82;drawTrain(x,w*.64,h*.73,w*.39,h*.159,1);x.restore();}
 if(!reduced)for(let i=0;i<68;i++){
  const xx=((i*91.6+time*.1007)%w+w)%w,yy=((i*33.7+time*.294)%h+h)%h;line(i%5===0?'#bddbc83b':'#badccc27',xx,yy,xx+2,yy+9+i%8);
 }
 for(const [i,p] of pulses.entries())if(p&&el()-p.birth<260)fill(p.color,w*gate-18,h*(i?.73:.47)-h*.10,36,h*.20);
 if(!g)return;
 for(const n of g.notes){
  const vis=(n.status==='wait'||n.status==='holding')&&n.at-time<visible+120;
  if(!vis){nodes.get(n)?.remove();nodes.delete(n);continue;}
  let e=nodes.get(n);
  if(!e){e=document.createElement('div');e.className='signal';e.dataset.lane=n.lane;e.innerHTML='<i class="tail"></i><b class="head">'+(n.hold?'━':'·')+'</b>';$('signals').append(e);nodes.set(n,e)}
  let xp=noteX(time,n.at), end=noteX(time,n.end);if(n.status==='holding')xp=gate;
  e.style.left=xp*100+'%';e.classList.toggle('holding',n.status==='holding');
  e.querySelector('.tail').style.width=n.hold?Math.max(0,(end-xp)*w)+'px':'0';e.querySelector('.tail').hidden=!n.hold;
 }
}
setMode(false);$('best').textContent=storage.best;
let seen=false;try{seen=localStorage.getItem(GUIDE_KEY)==='1'}catch{}if(!seen)openGuide();
new ResizeObserver(()=>render(g?now():photo)).observe(view);
