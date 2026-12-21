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
// The glass rides a rail: filtered friction, followed by a soft, short seat.
let railBuffer=null;
function glassSlide(slide,t){
 if(!railBuffer){
  railBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*5.1),ctx.sampleRate);
  const data=railBuffer.getChannelData(0);
  let low=0;
  for(let i=0;i<data.length;i++){
   low=.86*low+.14*(Math.random()*2-1);
   data[i]=low*(.80+.20*Math.sin(i/ctx.sampleRate*2*Math.PI*32));
  }
 }
 const rail=ctx.createBufferSource(),band=ctx.createBiquadFilter(),level=ctx.createGain();
 rail.buffer=railBuffer;
 band.type='bandpass';band.Q.value=.52;
 band.frequency.setValueAtTime(1220,t);
 band.frequency.exponentialRampToValueAtTime(430,t+slide);
 level.gain.setValueAtTime(.00035,t);
 level.gain.linearRampToValueAtTime(.17,t+slide*.15);
 level.gain.linearRampToValueAtTime(.095,t+slide*.59);
 level.gain.exponentialRampToValueAtTime(.00035,t+slide);
 rail.connect(band);band.connect(level);level.connect(ctx.destination);
 voices.add(rail);
 rail.onended=()=>{voices.delete(rail);rail.disconnect();band.disconnect();level.disconnect();};
 rail.start(t);rail.stop(t+slide);
 return slide;
}
export function cue(name,{slideSeconds=.23,delaySeconds=0}={}){
 const glass=name==='glass-slide';
 const notes=glass?[[875,0,.11,.014,'sine',790],[415,.008,.075,.027,'triangle',350]]:sounds[name], Audio=window.AudioContext||window.webkitAudioContext;
 if(!notes||!Audio||document.hidden)return;
 const id=++serial;
 function play(){
  if(id!==serial||document.hidden||ctx?.state!=='running')return;
  const started=ctx.currentTime;
  const t=started+(glass?delaySeconds+glassSlide(Math.max(.15,Math.min(5,slideSeconds)),started+delaySeconds)-.008:0);
  for(const [freq,delay,length,gain,shape,end=freq,attack=.008] of notes){
   if(voices.size>=(glass?13:10))break;
   const o=ctx.createOscillator(),v=ctx.createGain(),a=t+delay;
   o.type=shape;o.frequency.setValueAtTime(freq,a);o.frequency.exponentialRampToValueAtTime(end,a+length);
   v.gain.setValueAtTime(.00035,a);v.gain.linearRampToValueAtTime(gain,a+attack);
   if(name==='entrance')v.gain.exponentialRampToValueAtTime(gain*.28,a+length*.57);
   v.gain.exponentialRampToValueAtTime(.00035,a+length);
   o.connect(v);v.connect(ctx.destination);voices.add(o);
   o.onended=()=>{voices.delete(o);o.disconnect();v.disconnect();};
   o.start(a);o.stop(a+length+.01);
  }
  if(name==='entrance')return {ctx,id,end:started+(entranceCueMs+25)/1000};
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
