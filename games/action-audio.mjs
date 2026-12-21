// Compact audio cues, triggered by gameplay gestures. No autoplay or settings UI.
const sounds={
 // Original opening flourish: a soft low swell and ascending, plucked notes.
 entrance:[
  [146.83,0,2.70,.086,'sine',146.83,.22],
  [220,.025,2.57,.043,'triangle',220,.30],
  [293.66,.110,.88,.068,'triangle',293.66,.031],
  [349.23,.265,.96,.063,'triangle',349.23,.034],
  [440,.450,1.17,.058,'triangle',440,.042],
  [523.25,.640,1.17,.057,'triangle',523.25,.050],
  [587.33,.850,1.94,.075,'sine',587.33,.064],
  [698.46,.962,1.73,.039,'sine',698.46,.090],
  [880,1.065,1.70,.026,'sine',880,.12]
 ],
 focus:[[650,0,.065,.042,'sine']],
 shutter:[[150,0,.043,.105,'triangle'],[810,.026,.031,.039,'square']],
 clean:[[390,0,.08,.075,'sine',710]],
 mend:[[290,0,.062,.065,'triangle'],[435,.049,.075,.046,'sine']],
 tile:[[242,0,.048,.078,'triangle'],[330,.041,.066,.05,'sine']],
 done:[[330,0,.13,.061,'sine'],[440,.07,.15,.059,'sine'],[660,.15,.24,.057,'sine']]
};
const entranceCueMs=Math.ceil(1000*Math.max(...sounds.entrance.map(([,delay,length])=>delay+length+.01)));
let ctx=null,request=null,serial=0;
const voices=new Set();
// Original mechanism cue: the latch releases, the drive starts and glides to rest.
const activationBuffers=new Map();
function activationBuffer(duration){
 const key=Math.round(duration*1000);
 if(activationBuffers.has(key))return activationBuffers.get(key);
 const sampleRate=24000, n=Math.ceil(duration*sampleRate);
 const clip=ctx.createBuffer(1,n,sampleRate), pcm=clip.getChannelData(0);
 const twoPI=2*Math.PI;
 const short=duration<.4;
 let random=72911, rough=0, low=0, phase=0, sheen=0, drivePhase=0;
 for(let i=0;i<n;i++){
  const t=i/sampleRate,p=t/duration;
  const wake=Math.min(1,t/(short?.042:.19));
  const coast=Math.pow(Math.max(0,1-p),.60);
  const stop=Math.min(1,(duration-t)/(short?.036:.24));
  const freq=133+105*(1-Math.exp(-t/(short?.04:.29)))-55*p*p;
  phase+=twoPI*freq/sampleRate;
  sheen+=twoPI*(freq*2.07+4*Math.sin(twoPI*.55*t))/sampleRate;
  random=(Math.imul(random,1664525)+1013904223)>>>0;
  rough+=.11*((random/4294967296*2-1)-rough);
  low+=.024*(rough-low);
  const motion=.81+.12*Math.sin(twoPI*2.25*t)+.07*Math.sin(twoPI*4.7*t);
  const running=(.045*Math.sin(phase)+.009*Math.sin(sheen)+.063*(rough-low))*motion*wake*coast;
  const release=t*(short?39:16);
  const detail=(.010*Math.sin(twoPI*565*t)+.003*Math.sin(twoPI*825*t))*release*Math.exp(1-release)*Math.min(1,t/.058);
  const glint=Math.max(0,t-(short?.024:.115));
  const glassEnvelope=Math.min(1,glint/.055)*Math.exp(-glint/(short?.044:.105));
  const glass=(.011*Math.sin(twoPI*920*glint)+.003*Math.sin(twoPI*1464*glint))*glassEnvelope;
  // An idling engine's low, close-spaced pulses, without its rising rev.
  drivePhase+=twoPI*(49+6*Math.sin(Math.PI*p))/sampleRate;
  const pulse=.85+.15*Math.cos(drivePhase+.35*Math.sin(t*twoPI*3.1));
  const undertone=(.010*Math.sin(drivePhase)+.004*Math.sin(2*drivePhase+.4))*wake*coast;
  pcm[i]=(running*pulse+undertone+detail+glass)*stop*2.32;
 }
 activationBuffers.set(key,clip);
 return clip;
}
function playActivation(duration,delay){
 const clip=activationBuffer(duration);
 const node=ctx.createBufferSource();
 node.buffer=clip;node.connect(ctx.destination);voices.add(node);
 node.onended=()=>{voices.delete(node);node.disconnect();};
 node.start(ctx.currentTime+delay);
}
export function cue(name,{slideSeconds=.23,delaySeconds=0}={}){
 const glass=name==='glass-activate';
 const notes=glass?[]:sounds[name], Audio=window.AudioContext||window.webkitAudioContext;
 if(!notes||!Audio||document.hidden)return;
 const id=++serial;
 function play(){
  if(id!==serial||document.hidden||ctx?.state!=='running')return;
  if(glass)return playActivation(Math.max(.15,Math.min(5,slideSeconds)),delaySeconds);
  const started=ctx.currentTime,t=started;
  for(const [freq,delay,length,gain,shape,end=freq,attack=.008] of notes){
   if(voices.size>=10)break;
   const o=ctx.createOscillator(),v=ctx.createGain(),a=t+delay;
   o.type=shape;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(end,a+length);
   v.gain.setValueAtTime(.00035,a);v.gain.linearRampToValueAtTime(gain,a+attack);
   if(name==='entrance')v.gain.exponentialRampToValueAtTime(gain*.28,a+length*.57);
   v.gain.exponentialRampToValueAtTime(.00035,a+length);
   o.connect(v);v.connect(ctx.destination);voices.add(o);
   o.onended=()=>{voices.delete(o);o.disconnect();v.disconnect();};
   o.start(a);o.stop(a+length+.01);
  }
  if(name==='entrance'){
   const audioContext=ctx;
   setTimeout(()=>{if(ctx!==audioContext||document.hidden)return;activationBuffer(4.608);activationBuffer(.23);},110);
   return {ctx,id,end:started+(entranceCueMs+25)/1000};
  }
 }
 try{
  ctx??=new Audio();
  if(ctx.state==='running')return play();
  else{
   if(!request)request=Promise.resolve(ctx.resume()).finally(()=>{request=null;});
   return request.then(play).catch(()=>{});
  }
 }catch{}
}
export async function afterEntrance(start){
 // A blocked audio device must never block the visual entry.
 const scheduled=serial;
 let fallback;
 const ended=await Promise.race([Promise.resolve(start),new Promise(resolve=>{fallback=setTimeout(resolve,650);})]);
 clearTimeout(fallback);
 if(!ended){if(serial===scheduled)serial++;return;}
 await new Promise(resolve=>{
  const poll=()=>{
   const remaining=ended.end-ended.ctx.currentTime;
   if(remaining<=0||document.hidden||ended.ctx.state!=='running'||serial!==ended.id){resolve();return;}
   setTimeout(poll,Math.max(10,remaining*1000));
  };
  poll();
 });
}
function silence(){
 serial++;for(const o of voices){try{o.stop();}catch{}}
 if(ctx?.state==='running')void ctx.suspend().catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();});
window.addEventListener('pagehide',silence);

