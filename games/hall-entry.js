(() => {
  const entrance = document.getElementById('hall-entry');
  const gate = document.getElementById('hall-gate');
  const content = document.getElementById('hall-gate-content');
  const heading = document.getElementById('play-menu-title');
  const note = document.getElementById('hall-entry-note');
  const list = document.getElementById('more-games');
  entrance.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    gate.removeAttribute('data-sealed');
    content.inert = false;
    content.removeAttribute('aria-hidden');
    entrance.setAttribute('aria-expanded', 'true');
    note.hidden = true;
    heading.focus({ preventScroll: true });
    list.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
})();
