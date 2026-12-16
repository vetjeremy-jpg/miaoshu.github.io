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
  const key='moonlit-hall-unsealed-v1';
  let opened=false,scroll=0;
  const unlock=()=>{
    opened=true;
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
    clearTimeout(scroll);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior=reduced?'instant':'smooth';
    if(opened){showList(behavior);return;}
    try{sessionStorage.setItem(key,'1');}catch{}
    cover.classList.add('rings-lit');
    cue('entrance');
    setTimeout(()=>cover.classList.remove('rings-lit'),1250);
    unlock();
    if(reduced)showList(behavior);else scroll=setTimeout(()=>showList(behavior),650);
  });
})();
