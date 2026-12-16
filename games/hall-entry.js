import {cue} from './action-audio.mjs?v=moonrise29';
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
  function revealGlass(behavior){
    const draw=()=>{
      gate.classList.add('glass-drawing');
      unlock();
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
      if((y>=-24&&y<=50&&steady>=4)||now-began>=960)setTimeout(draw,140);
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
  entrance.addEventListener('click',()=>{
    if(opening)return;
    clearTimeout(scroll);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior=reduced?'instant':'smooth';
    if(opened){showList(behavior);return;}
    opening=true;
    cover.classList.add('hall-entered','rings-lit');
    try{sessionStorage.setItem(key,'1');}catch{}
    const phone=matchMedia('(max-width: 670px)').matches;
    cue('entrance');
    setTimeout(()=>cover.classList.remove('rings-lit'),phone?1550:1250);
    scroll=setTimeout(()=>revealGlass(behavior),810);
  });
})();
