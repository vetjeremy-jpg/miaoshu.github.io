// Two original night pieces: exposed felt piano indoors; fingerpicked strings by the water.
const scores={
 restoration:{beat:1.02,steps:10,attack:.025,partials:[[1,1],[2.004,.17],[3.012,.056],[4.024,.024]], decay:.55, bars:[
  [45,52,59,60,64],[41,48,57,60,64],[48,55,62,64,67],[43,50,57,59,62],
  [45,52,59,60,69],[38,45,53,57,64],[41,48,55,57,60],[40,47,55,59,62]
 ], melody:[[69,67,64],[65,69,72],[71,67,64],[62,67,65],[72,71,69],[65,64,62],[64,60,57],[59,62,64]]},
 camera:{beat:.43,steps:12,attack:.011,partials:[[1,1],[2,.33],[3,.19],[4,.095],[5.002,.053]], decay:.19, bars:[
  [50,57,64,66,69],[47,54,62,66,71],[43,50,57,62,66],[45,52,59,61,64],
  [50,57,62,66,69],[42,54,57,64,69],[43,50,57,62,71],[45,52,57,61,64]
 ], melody:[[76,78],[74,78],[71,74],[73,76],[81,78],[76,73],[74,71],[73,69]]}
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
  if(voices.size>=30)return;
  const hz=440*Math.pow(2,(midi-69)/12);
  const env=ctx.createGain(), parts=[];
  const voice={env,parts};voices.add(voice);
  env.gain.setValueAtTime(.0001,at);
  env.gain.linearRampToValueAtTime(level,at+(sustained ? .47 : score.attack));
  env.gain.exponentialRampToValueAtTime(Math.max(.0002,level*(sustained ? .62 : .37)),at+(sustained?length-.55:score.decay));
  env.gain.exponentialRampToValueAtTime(.0001,at+length);
  env.connect(out);
  // Upper harmonics decay faster on the picked strings than on the felt piano.
  for(const [ratio,weight] of score.partials){
   const osc=ctx.createOscillator(), mix=ctx.createGain();
   osc.type='sine';osc.frequency.value=hz*ratio;
   mix.gain.setValueAtTime(weight,at);
   if(ratio!==1)mix.gain.exponentialRampToValueAtTime(.003,at+score.decay*(1+1/ratio));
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
   const steps=score.steps,p=beat%steps;
   const phrase=Math.floor(beat/steps)%score.bars.length;
   const [bass,fifth,middle,colour,top]=score.bars[phrase];
   const motif=score.melody[phrase];
   if(steps===10){
    // Piano rests stay audible: hold broken chords, then leave room after each motif.
    if(p===0){note(bass,next,.057,4.3);note(middle,next+.065,.028,3.2);note(colour,next+.135,.026,3);note(motif[0],next+.19,.044,2.45);}
    if(p===3)note(motif[1],next+.09,.041,2.35);
    if(p===6){note(fifth,next-.025,.025,2.33);note(motif[2],next+.048,.036,2.7);}
    if(p===8&&phrase%2===1)note(top,next,.026,2.38);
   }else{
    // Alternating thumb and upper strings at two rolling six-note accents.
    const strings=[bass,colour,middle,top,fifth,colour,fifth,top,middle,colour,bass,top];
    const accent=p===0||p===6?.057:p===3||p===9?.033:.022;
    note(strings[p],next,accent,p===0||p===6?1.34:.83);
    if(p===2||p===8)note(motif[p===2?0:1],next+.026,.034,1.08);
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
