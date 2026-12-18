// Two original felt-key scores. Deliberately independent of gameplay and action cues.
const scores={
 restoration:{beat:.9, attack:.034, partial:2.003, shimmer:.13, melody:[69,67,64,67,69,72,67,64], bars:[
  [50,57,62,65,69],[46,53,60,62,65],[41,53,57,60,64],[48,55,60,62,64],
  [50,57,60,65,67],[46,53,57,60,65],[43,50,58,62,65],[45,52,55,61,64]
 ]},
 camera:{beat:.76, steps:6, attack:.013, partial:2.002, shimmer:.25, melody:[
  [74,76,78],[81,78,76],[74,71,74],[76,73,69],
  [71,74,78],[76,74,71],[73,76,81],[78,76,73]
 ], bars:[
  [50,57,61,66,69],[47,54,61,66,69],[43,50,54,59,62],[45,52,59,61,64],
  [47,54,57,62,66],[43,50,54,57,62],[45,52,57,61,64],[45,52,55,61,64]
 ]}
};
const masterLevel=1.5;
function installScore(score, surface){
 const Factory=window.AudioContext||window.webkitAudioContext;
 if(!Factory||!surface)return;
 let ctx, out, timer, generation=0, starting=false, beat=0, next=0, muted=false;
 const control=document.getElementById('game-music');
 const label=on=>{if(control){control.textContent=on?'暫停配樂':'播放配樂';control.setAttribute('aria-pressed',String(on));}};
 if(control)control.hidden=false;
 const voices=new Set();
 function note(midi, at, level, length, sustained=false){
  if(voices.size>=24)return;
  const hz=440*Math.pow(2,(midi-69)/12);
  const env=ctx.createGain(), parts=[];
  const voice={env,parts};voices.add(voice);
  env.gain.setValueAtTime(.0001,at);
  env.gain.linearRampToValueAtTime(level,at+(sustained ? .47 : score.attack));
  env.gain.exponentialRampToValueAtTime(Math.max(.0002,level*(sustained ? .62 : .37)),at+(sustained?length-.55:.34));
  env.gain.exponentialRampToValueAtTime(.0001,at+length);
  env.connect(out);
  // The near-octave partial dies away first, like a soft felt-piano strike.
  for(const [ratio,weight] of [[1,1],[score.partial,sustained ? .04 : score.shimmer]]){
   const osc=ctx.createOscillator(), mix=ctx.createGain();
   osc.type='sine';osc.frequency.value=hz*ratio;
   mix.gain.setValueAtTime(weight,at);
   if(ratio!==1)mix.gain.exponentialRampToValueAtTime(.007,at+.30);
   osc.connect(mix);mix.connect(env);parts.push({osc,mix});
  }
  let live=parts.length;
  for(const {osc,mix} of parts){
   osc.onended=()=>{osc.disconnect();mix.disconnect();if(--live===0){env.disconnect();voices.delete(voice);}};
   osc.start(at);osc.stop(at+length+.025);
  }
 }
 function tick(){
  if(document.hidden||ctx.state!=='running'){pause();return;}
  const now=ctx.currentTime;
  // Never replay a backlog after a browser timer stall.
  if(next<now-.08)next=now+.05;
  while(next<now+.24){
   const steps=score.steps??8,p=beat%steps;
   const phrase=Math.floor(beat/steps)%score.bars.length;
   const [bass,fifth,middle,colour,top]=score.bars[phrase];
   if(score.steps===6){
    // A small three-beat night waltz: bass, two soft chord pulses and a picked melody.
    const motif=score.melody[phrase];
    if(p===0){note(bass,next,.052,2.15);note(motif[0],next+.035,.036,1.7);}
    if(p===2){note(fifth,next,.023,1.45);note(colour,next+.018,.024,1.23);}
    if(p===3)note(motif[1],next,.032,1.35);
    if(p===4){note(middle,next,.024,1.24);note(top,next+.017,.019,1.02);}
    if(p===5)note(motif[2],next,.026,1.48);
    beat++;next+=score.beat/2;continue;
   }
   if(p===0){
    note(bass,next,.055,2.45);
    note(colour-12,next,.022,score.beat*4+.25,true);
   }
   if(p===1||p===5)note(p===1?middle:fifth,next,.033,1.73);
   if(p===2||p===6)note(p===2?colour:top,next,.043,1.85);
   if(p===4)note(fifth,next,.036,2.02);
   if(p===3 || (p===7 && phrase%2===0)){
    note(p===3?score.melody[phrase]:top,next,p===3?.028:.018,score.partial>3?1.45:2.25);
   }
   beat++;next+=score.beat/2;
  }
 }
 function startClock(){
  if(document.hidden||muted||timer!==undefined||ctx?.state!=='running')return;
  next=ctx.currentTime+.045;timer=setInterval(tick,100);tick();label(true);
 }
 function pause(){
  generation++;starting=false;label(false);
  if(timer!==undefined){clearInterval(timer);timer=undefined;}
  for(const voice of voices){
   voice.env.disconnect();
   for(const {osc} of voice.parts){try{osc.stop();}catch{}}
  }
  voices.clear();
 }
 async function begin(event){
  if(!event.isTrusted||muted||document.hidden||timer!==undefined||
     (event.type==='keydown'&&(event.repeat||!['Enter',' '].includes(event.key)))||
     (event.target instanceof Element&&event.target.closest('a, [disabled]')))return;
  // Some WebKit versions only unlock on click/touchend, not pointerup.
  if(starting){if(event.type==='click'||event.type==='touchend')void ctx?.resume().catch(()=>{});return;}
  const request=++generation;starting=true;
  try{
   if(!ctx){ctx=new Factory();out=ctx.createGain();out.gain.value=masterLevel;out.connect(ctx.destination);}
   if(ctx.state!=='running')await ctx.resume();
   if(generation===request)startClock();
  }catch{if(generation===request)pause();}
  finally{if(generation===request)starting=false;}
 }
 control?.addEventListener('click',e=>{
  if(timer!==undefined||starting){muted=true;pause();}
  else{muted=false;void begin(e);}
 });
 for(const type of ['click','touchend','pointerup','keydown'])surface.addEventListener(type,e=>{if(e.target!==control)void begin(e);},{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 window.addEventListener('pagehide',pause);
 // A context already permitted by the browser may run immediately. Never wait
 // for a blocked autoplay promise; the first in-game gesture can resume it.
 if(!document.hidden){
  try{ctx=new Factory();out=ctx.createGain();out.gain.value=masterLevel;out.connect(ctx.destination);startClock();}
  catch{void ctx?.close?.().catch(()=>{});ctx=out=undefined;}
 }
}
const score=scores[new URL(import.meta.url).searchParams.get('scene')];
if(score)installScore(score,document.querySelector('main'));
