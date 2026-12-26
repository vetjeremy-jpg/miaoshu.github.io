(() => {
  'use strict';
  const photo=document.querySelector('.cover-photo'), tip=document.querySelector('#coastSoundTip'), button=document.querySelector('#coastSoundStart');
  if(!photo||!tip||!button)return;
  let ctx, master, buffers, loaded, active=false, unlocked=false, timer, queued=false;
  let loops=[], wind=null, windTimer, gust=null;
  let waveGain, waveTimer;
  const waveVisual=photo.querySelector('.coast-front'), foamVisual=photo.querySelector('.shore-foam-strip-v22');
  // Keep the field recording intact. A small, smoothly varying gain follows
  // the actual visual wave phase, not an independent audio clock.
  function syncWave(){
    if(!active||!waveGain||!ctx||ctx.state!=='running')return;
    let phase;
    const native=photo.querySelector('#seaNativeV27');
    if(native&&photo.dataset.nativeSea==='playing'&&Number.isFinite(native.currentTime)){phase=((native.currentTime+3.6)/6.4)%1;}
    else try{phase=waveVisual?.getAnimations?.().find(a=>a.animationName==='coastFront')?.effect?.getComputedTiming().progress;}catch{}
    if(typeof phase!=='number'||!Number.isFinite(phase)){
      waveGain.gain.setTargetAtTime(.62,ctx.currentTime,.30);
      photo.dataset.waveSync='fallback';return;
    }
    const crest=.5+.5*Math.cos(2*Math.PI*(phase-.68));
    let wash;
    if(native&&photo.dataset.nativeSea==='playing'&&Number.isFinite(native.currentTime)){wash=((native.currentTime+.5-5.55+6.4)/6.4)%1;}
    else try{wash=foamVisual?.getAnimations?.()[0]?.effect?.getComputedTiming().progress;}catch{}
    const foam=typeof wash==='number'?.5+.5*Math.cos(2*Math.PI*(wash-.38)):crest;
    const incoming=.5+.5*Math.cos(2*Math.PI*phase);
    const swell=.70*crest+.18*foam+.12*incoming;
    const target=.55+.14*swell;
    waveGain.gain.setTargetAtTime(target,ctx.currentTime,.28);
    photo.dataset.waveSync=native&&photo.dataset.nativeSea==='playing'?'video-phase':'visual-phase';
    photo.dataset.wavePhase=phase.toFixed(3);
    photo.dataset.waveGain=target.toFixed(3);
  }
  function startWaveSync(){clearInterval(waveTimer);syncWave();waveTimer=setInterval(syncWave,180);}
  function stopWaveSync(){clearInterval(waveTimer);waveTimer=null;photo.dataset.waveSync='paused';}
  const names=['piano-v13.mp3','waves-v10.mp3','bird-v14.mp3'], pending=new Map();
  function raw(i){if(!pending.has(i)){pending.set(i,fetch(names[i],{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('audio unavailable');return r.arrayBuffer()}).catch(e=>{pending.delete(i);throw e}))}return pending.get(i)}
  function prepare(){if(document.hidden||navigator.connection?.saveData||!visible())return; for(const i of [0,1,2])raw(i).catch(()=>{});}
  function afterCover(){const run=()=>{if('requestIdleCallback'in window)requestIdleCallback(prepare,{timeout:2200});else setTimeout(prepare,1100)}; if(!document.readyState||document.readyState==='complete')run();else window.addEventListener('load',run,{once:true});}
  const cover=photo.querySelector('img');if(cover?.complete)afterCover();else cover?.addEventListener('load',afterCover,{once:true});
  if('IntersectionObserver'in window)new IntersectionObserver(es=>{if(es[0].isIntersecting&&document.readyState==='complete'){if('requestIdleCallback'in window)requestIdleCallback(prepare,{timeout:1800});else setTimeout(prepare,900)}},{threshold:0}).observe(photo);
  const set=(s)=>{photo.dataset.soundState=s;};
  set('awaiting-gesture');
  function visible(){
    const r=photo.getBoundingClientRect(),h=innerHeight,w=innerWidth;if(!r.width||!r.height)return 0;
    return Math.max(0,Math.min(r.bottom,h)-Math.max(r.top,0))/Math.min(r.height,h)*
      Math.max(0,Math.min(r.right,w)-Math.max(r.left,0))/Math.min(r.width,w);
  }
  // No wind audio; lily motion remains independent.
  async function unlock(){
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
        ctx.addEventListener('statechange',()=>{if(ctx.state==='running')update();});
      }
      await ctx.resume();unlocked=ctx.state==='running';if(!unlocked){button.removeAttribute('aria-disabled');tip.textContent='請點一下開啟聲景。';return;}
      if(!loaded){
        button.textContent='正在載入聲景…';button.setAttribute('aria-disabled','true');
        const get=async i=>{const data=await raw(i);try{return await ctx.decodeAudioData(data.slice(0));}finally{pending.delete(i)}};
        loaded=Promise.all([0,1].map(get)).then(b=>{
          buffers=b;
          button.textContent='♪ 聲景已開啟';button.setAttribute('aria-disabled','true');
          photo.dataset.soundTracks='piano,waves';
          photo.dataset.pianoDuration=b[0].duration.toFixed(3);
          photo.dataset.wavesDuration=b[1].duration.toFixed(3);
          update();
          get(2).then(bird=>{buffers[2]=bird;photo.dataset.soundTracks='piano,waves,bird';photo.dataset.birdDuration=bird.duration.toFixed(3);}).catch(()=>{});
        }).catch(()=>{loaded=null;set('audio-load-error');button.textContent='♪ 重新載入聲景';button.removeAttribute('aria-disabled');tip.textContent='聲音尚未載入，請再點一次。';});
      }
      tip.textContent='停留在照片聆聽，滑開後淡出。';update();
    }catch(e){set('awaiting-gesture');button.removeAttribute('aria-disabled');button.textContent='♪ 點此聆聽山海';}
  }
  function startLoops(){
    if(loops.length)return;
    for(const i of [0,1]){
      const s=ctx.createBufferSource();s.buffer=buffers[i];s.loop=true;
      const g=ctx.createGain();g.gain.value=i===0?0.93:i===1?.62:.30;if(i===1)waveGain=g;s.connect(g);let pan=ctx.createStereoPanner?ctx.createStereoPanner():null;if(pan){pan.pan.value=i===1?.26:i===3?-.12:0;g.connect(pan);pan.connect(master);}else g.connect(master);s.start(0);loops.push(s);s.onended=()=>{g.disconnect();if(pan)pan.disconnect();};
    }
    photo.dataset.loop='true';scheduleBird(true);
  }
  function scheduleBird(first=false){
    clearTimeout(windTimer);
    if(!active)return;
    windTimer=setTimeout(startBird,first?2400:10000+Math.random()*14000);
  }
  function startBird(){
    if(!active||wind||!buffers||ctx.state!=='running')return;
    if(!buffers[2]){scheduleBird();return;}
    const s=ctx.createBufferSource(),g=ctx.createGain();
    s.buffer=buffers[2];s.connect(g);g.gain.value=.75;g.connect(master);
    wind={source:s,gain:g};photo.dataset.birdState='calling';
    s.onended=()=>{s.disconnect();g.disconnect();if(wind?.source===s){wind=null;photo.dataset.birdState='quiet';scheduleBird();}};
    s.start();
  }
  function stopAll(){
    stopWaveSync();waveGain=null;clearTimeout(windTimer);
    for(const s of loops){try{s.stop();}catch{}s.disconnect();}
    loops=[];
    if(wind){try{wind.source.stop();}catch{}wind.gain.disconnect();wind.source.disconnect();wind=null;}
    photo.dataset.birdState='quiet';photo.dataset.loop='false';
  }
  function transition(on){
    if(!ctx||!buffers||ctx.state!=='running')return;
    clearTimeout(timer);
    if(on){const existing=loops.length;startLoops();startWaveSync();if(existing&&!wind)scheduleBird(true);}
    else {stopWaveSync();clearTimeout(windTimer);}
    if(!loops.length)return;
    const now=ctx.currentTime;
    if(master.gain.cancelAndHoldAtTime)master.gain.cancelAndHoldAtTime(now);
    else{const v=master.gain.value;master.gain.cancelScheduledValues(now);master.gain.setValueAtTime(v,now);}
    master.gain.linearRampToValueAtTime(on?.82:0,now+(on?1.6:1.3));
    photo.dataset.gainTarget=on?'0.82':'0';set(on?'fading-in':'fading-out');
    timer=setTimeout(()=>{if(on&&active)set('playing');else if(!on&&!active){stopAll();set('silent');}},on?1650:1350);
  }
  function update(){
    if(!unlocked||!buffers||ctx.state!=='running')return;
    const next=!document.hidden&&visible()>0;
    if(next!==active){active=next;transition(next);}
    else if(!active&&!loops.length)set('silent');
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;update();});}}
  button.addEventListener('click',()=>{if(!unlocked||!buffers)unlock();});
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){active=false;transition(false);}else update();});
})();
