'use strict';
// Recorded CC0 effects; attribution in index.html. Score: Aphelion by Scott Buckley, CC BY 4.0.
const arenaSound=(()=>{
 const music=document.getElementById('orbit-music'), button=document.getElementById('arena-audio');
 let stage='menu', enabled=true, primed=false, ctx, main, reflection, engine, engineAmp, bank={}, next=0, run=0, active=new Set();
 const files={shot:'arena-blaster.mp3',hit:'impact-target-v7.mp3',hitSelf:'impact-player-v7.mp3',explode:'arena-explosion.mp3'};
 const fetches={}, decoded={}, pending={};
 const cap=(x,a,b)=>Math.max(a,Math.min(b,x));
 function paint(){button.textContent=enabled?'聲音：開':'聲音：關';button.setAttribute('aria-pressed',String(enabled));}
 function audition(withMusic=true){
  if(!enabled||document.hidden)return;
  if(withMusic){
   primed=true;
   const stamp=++run;
   music.volume=.75;
   try{const play=music.play();if(play?.catch)play.catch(()=>{if(run===stamp)button.title='瀏覽器沒有播出音樂，可以再點聲音開關試一次。';});}catch{}
  }
  try{
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!ctx&&Audio){
    ctx=new Audio();main=ctx.createGain();main.gain.value=.72;
    const guard=ctx.createDynamicsCompressor();guard.threshold.value=-4;guard.ratio.value=8;guard.attack.value=.004;guard.release.value=.13;
    main.connect(guard).connect(ctx.destination);
    if(typeof ctx.createDelay==='function'&&typeof ctx.createStereoPanner==='function'){
     reflection=ctx.createDelay(.16);reflection.delayTime.value=.072;
     const soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.value=2750;
     const returnGain=ctx.createGain();returnGain.gain.value=.13;
     reflection.connect(soft).connect(returnGain).connect(main);
    }
    engine=ctx.createOscillator();engine.type='triangle';engine.frequency.value=47;
    const low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=225;low.Q.value=.65;
    engineAmp=ctx.createGain();engineAmp.gain.value=0;engine.connect(low).connect(engineAmp).connect(main);engine.start();
   }
   if(ctx){main.gain.setTargetAtTime(.72,ctx.currentTime,.018);if(ctx.state!=='running')void ctx.resume().catch(()=>{});}
  }catch{}
 }
 function hush(){
  run++;music.pause();
  if(ctx&&main){engineAmp?.gain.setTargetAtTime(0,ctx.currentTime,.022);main.gain.setTargetAtTime(0,ctx.currentTime,.012);}
  for(const src of active){try{src.stop();}catch{}}active.clear();
 }
 function scene(nextStage){
  stage=nextStage;
  if(stage==='play'){hush();audition();for(const k of Object.keys(files))void load(k);return;}
  if(stage!=='done'){hush();return;}
  music.pause();try{music.currentTime=0;}catch{}
  if(ctx&&engineAmp)engineAmp.gain.setTargetAtTime(0,ctx.currentTime,.045);
  // Let the final impact decay, but never resume sound on an ended round.
  setTimeout(()=>{if(stage==='done')hush();},950);
 }
 button.addEventListener('click',()=>{if(!primed&&enabled){audition();return;}enabled=!enabled;paint();if(enabled)audition();else hush();});
 window.addEventListener('pagehide',hush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();else if(stage==='play' && enabled)audition();});
 paint();
 function load(kind){
  if(!ctx||!files[kind])return Promise.resolve(null);
  if(decoded[kind])return Promise.resolve(decoded[kind]);
  if(!fetches[kind])fetches[kind]=fetch('./'+files[kind]).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer();}).catch(()=>null);
  return pending[kind]??=fetches[kind].then(raw=>raw?ctx.decodeAudioData(raw.slice(0)):null).then(asset=>{if(asset)decoded[kind]=asset;return asset;}).catch(()=>null).finally(()=>{delete pending[kind];});
 }
 const durations={shot:.23,hit:.36,hitSelf:.48,explode:.7,boost:.47,shield:.49};
 function make(kind){
  const d=durations[kind],b=ctx.createBuffer(1,Math.round(ctx.sampleRate*d),ctx.sampleRate), out=b.getChannelData(0);
  let seed=14519,smooth=0;
  for(let i=0;i<out.length;i++){
   const t=i/ctx.sampleRate;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;smooth+=.087*(noise-smooth);
   let y;
   if(kind==='explode'||kind==='hit'||kind==='hitSelf'){
    y=(smooth*.9+Math.sin(2*Math.PI*(65*t+1.9*(1-Math.exp(-16*t))))*.64)*Math.exp(-t*9);
   }else if(kind==='shot'){
    const tau=2*Math.PI;
    // Airy pulse with a quick upward sweep, followed by a soft, close slapback.
    const laser=q=>q<0?0:Math.sin(tau*(350*q-3.8*(1-Math.exp(-58*q))))*Math.exp(-q*28)*Math.min(1,q/.0035);
    const air=(noise-smooth)*.16*Math.exp(-t*48);
    const snap=Math.sin(tau*(126*t+1.38*(1-Math.exp(-61*t))))*.44*Math.exp(-t*46);
    y=.84*laser(t)+.15*laser(t-.058)+.056*laser(t-.112)+air+snap;
   }else if(kind==='boost'){
    y=(smooth*.68+Math.sin(2*Math.PI*(52*t+125*t*t))*.28)*Math.sin(Math.PI*t/d)**2;
   }else{
    y=(Math.sin(2*Math.PI*392*t)*.23+Math.sin(2*Math.PI*586*t)*.13+Math.sin(2*Math.PI*784*t)*.07)*Math.min(1,t*20)*Math.exp(-t*8);
   }
   out[i]=Math.tanh(y*1.5)*Math.min(1,i/49,(out.length-i)/(ctx.sampleRate*.045));
  }
  return b;
 }
 function playBuffer(kind,asset,friendly,position=0){
  if(!asset||!main||ctx?.state!=='running')return;
  const src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=asset;
  src.playbackRate.value=friendly?1:(kind==='explode'||kind==='hitSelf')?1:.92;
  g.gain.value=kind==='shot'?(friendly?.84:.49):kind==='hit'?.74:kind==='hitSelf'?.79:kind==='explode'?.86:kind==='boost'?.53:.57;
  src.connect(g);
  if(typeof ctx.createStereoPanner==='function'){
   const pan=ctx.createStereoPanner();
   pan.pan.value=cap(position*(kind==='hitSelf'?.64:1),-.92,.92);
   g.connect(pan).connect(main);
   if(reflection&&(kind==='shot'||kind==='hit'||kind==='hitSelf'||kind==='explode')){
    const tail=ctx.createStereoPanner();tail.pan.value=-pan.pan.value*.7;
    g.connect(tail).connect(reflection);
   }
  }else g.connect(main);
  active.add(src);src.onended=()=>active.delete(src);src.start();
 }
 function fx(kind,friendly=true,position=0){
  if(!enabled||stage!=='play'||ctx?.state!=='running'||!main)return;
  playBuffer(kind,decoded[kind]??(bank[kind]??=make(kind)),friendly,position);
 }
 let sampleToken=0;
 document.querySelectorAll('[data-arena-sample]').forEach(el=>el.addEventListener('click',async()=>{
  const status=document.getElementById('arena-audio-status');
  if(stage==='play'){status.textContent='請先暫停對戰再試聽。';return;}
  if(!enabled){status.textContent='請先開啟聲音。';return;}
  const token=++sampleToken, stamp=run, kind=el.dataset.arenaSample;
  status.textContent='';audition(false);
  const asset=decoded[kind]??await load(kind);
  if(token!==sampleToken||run!==stamp||stage==='play'||document.hidden||!enabled)return;
  if(!asset||ctx?.state!=='running'){status.textContent='沒能播放，請再點一次。';return;}
  for(const current of active){try{current.stop();}catch{}}active.clear();
  playBuffer(kind,asset,true,{shot:-.7,hit:.7,hitSelf:0,explode:.38}[kind]??0);
 }));
 function drive(speed,boost=false){
  if(!enabled||stage!=='play'||ctx?.state!=='running'||!engineAmp||ctx.currentTime<next)return;
  next=ctx.currentTime+.065;
  const v=cap(speed/191,0,1);
  engine.frequency.setTargetAtTime(46+22*v+(boost?26:0),ctx.currentTime,.08);
  engineAmp.gain.setTargetAtTime(.017+.033*v+(boost?.046:0),ctx.currentTime,.065);
 }
 return {scene,fx,drive};
})();
