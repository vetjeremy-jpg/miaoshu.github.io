import {cue} from './action-audio.mjs?v=moonrise29';
(() => {
  const entrance = document.getElementById('hall-entry');
  const gate = document.getElementById('hall-gate');
  const content = document.getElementById('hall-gate-content');
  const heading = document.getElementById('play-menu-title');
  const note = document.getElementById('hall-entry-note');
  const list = document.getElementById('more-games');
  const cases = document.getElementById('cases');
  const cover=entrance.closest('.clearing-cover');
  let flashEnd=0,scroll=0;
  entrance.addEventListener('click', () => {
    clearTimeout(flashEnd);clearTimeout(scroll);
    cover.classList.remove('rings-lit');
    void cover.offsetWidth;
    cover.classList.add('rings-lit');
    cue('entrance');
    flashEnd=setTimeout(()=>cover.classList.remove('rings-lit'),1250);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    gate.removeAttribute('data-sealed');
    content.inert = false;
    cases.hidden = false;
    content.removeAttribute('aria-hidden');
    entrance.setAttribute('aria-expanded', 'true');
    note.hidden = true;
    const reveal=()=>{
      if(document.activeElement===entrance||document.activeElement===document.body)heading.focus({preventScroll:true});
      list.scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
    };
    if(reduced)reveal();else scroll=setTimeout(reveal,650);
  });
})();
