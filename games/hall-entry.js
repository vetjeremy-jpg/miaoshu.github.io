import {cue,afterEntrance} from './action-audio.mjs?v=glass-slide4';
(() => {
  const entrance=document.getElementById('hall-entry');
  const gate=document.getElementById('hall-gate');
  const content=document.getElementById('hall-gate-content');
  const heading=document.getElementById('play-menu-title');
  const note=document.getElementById('hall-entry-note');
  const list=document.getElementById('more-games');
  const cases=document.getElementById('cases');
  const cover=entrance.closest('.clearing-cover');
  const key='moonlit-hall-unsealed-v4';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const motionButtons=[...document.querySelectorAll('.hall-motion-choice')];
  let fullMotion=false;
  const updateMotion=()=>{
    document.documentElement.classList.toggle('hall-full-motion',motion.matches&&fullMotion);
    for(const button of motionButtons){
      button.hidden=!motion.matches;
      button.textContent=fullMotion?'改回減少動態':'播放完整動態';
    }
  };
  for(const button of motionButtons)button.addEventListener('click',()=>{
    fullMotion=!fullMotion;updateMotion();
  });
  motion.addEventListener?.('change',()=>{fullMotion=false;updateMotion();});
  updateMotion();
  let opened=false,opening=false,scroll=0;
  const unlock=()=>{
    opened=true;opening=false;
    cover.classList.add('hall-entered');
    gate.removeAttribute('data-sealed');
    content.inert=false;
    content.removeAttribute('aria-hidden');
    cases.hidden=false;
    entrance.setAttribute('aria-expanded','true');
    note.hidden=true;
  };
  const showList=(behavior,forceFocus=false)=>{
    if(forceFocus||document.activeElement===entrance||document.activeElement===document.body)
      heading.focus({preventScroll:true});
    list.scrollIntoView({block:'start',behavior});
  };
  function revealGlass(behavior,finished){
    const draw=()=>{
      gate.classList.add('glass-drawing');
      unlock();
      const toSeconds=s=>parseFloat(s)/(s.trim().endsWith('ms')?1000:1);
      const tracks=Array.from(gate.querySelectorAll('.play-deck > .play-card'),card=>{
          const style=getComputedStyle(card,'::after');
          const index=style.transitionProperty.split(',').findIndex(p=>p.trim()==='transform');
          if(index<0)return null;
          const time=value=>{const parts=value.split(',');return toSeconds(parts[index%parts.length])||0;};
          const duration=time(style.transitionDuration),delay=Math.max(0,time(style.transitionDelay));
          return duration>0?{start:delay,end:delay+duration}:null;
        }).filter(Boolean);
      const delay=tracks.length?Math.min(...tracks.map(track=>track.start)):0;
      const end=tracks.length?Math.max(...tracks.map(track=>track.end)):.23;
      cue('glass-slide',{slideSeconds:end-delay,delaySeconds:delay});
      setTimeout(()=>gate.classList.remove('glass-drawing'),5100);
    };
    showList(behavior,true);
    // Wait until the picker is in view and the scrolling has settled.
    const began=performance.now();
    let previous=NaN,steady=0;
    const wait=()=>requestAnimationFrame(now=>{
      const y=list.getBoundingClientRect().top;
      steady=Math.abs(y-previous)<1?steady+1:0;
      previous=y;
      if((y>=-24&&y<=50&&steady>=4)||now-began>=960)setTimeout(()=>{void finished.then(draw);},140);
      else wait();
    });
    wait();
  }
  const home=document.getElementById('hall-home-top');
  home?.addEventListener('click',()=>{
    try{sessionStorage.removeItem(key);}catch{}
  });
  let resumed=false;
  try{resumed=sessionStorage.getItem(key)==='1';}catch{}
  if(resumed){
    unlock();
    const here=new URL('./',location.href);
    try{
      const previous=new URL(document.referrer);
      if(!location.hash&&previous.origin===here.origin&&previous.pathname!==here.pathname&&previous.pathname.startsWith(here.pathname)&&previous.pathname!==here.pathname+'index.html')
        requestAnimationFrame(()=>showList('instant',true));
    }catch{}
  }
  // Let this first click jump directly even while the case module is loading.
  document.getElementById("harbor-picker")?.addEventListener("click",e=>{
   if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();cases.hidden=false;
   if(location.hash!=="#cases")history.pushState(null,"","#cases");
   document.getElementById("case-picker-title").focus({preventScroll:true});
   cases.scrollIntoView({block:"start",behavior:"instant"});
  });
  entrance.addEventListener('click',()=>{
    if(opening)return;
    clearTimeout(scroll);
    const reduced=motion.matches&&!fullMotion;
    const behavior=reduced?'instant':'smooth';
    if(opened){showList(behavior);return;}
    opening=true;
    cover.classList.add('hall-entered','rings-lit');
    try{sessionStorage.setItem(key,'1');}catch{}
    const phone=matchMedia('(max-width: 670px)').matches;
    const finished=afterEntrance(cue('entrance'));
    setTimeout(()=>cover.classList.remove('rings-lit'),phone?1550:1250);
    scroll=setTimeout(()=>revealGlass(behavior,finished),810);
  });
})();
