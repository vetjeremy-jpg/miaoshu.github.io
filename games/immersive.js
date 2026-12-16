(() => {
  const script = document.currentScript;
  const spec = script?.dataset.immersive;
  if (!spec) return;
  const mystery = spec === 'mystery';
  const root = document.documentElement;
  const surface = document.querySelector(mystery ? '#game' : spec);
  if (!surface || surface.dataset.immersiveReady) return;
  surface.dataset.immersiveReady = 'true';
  const bar = document.createElement('div');
  bar.className = 'ml-playbar';
  bar.setAttribute('role','navigation');
  bar.setAttribute('aria-label','遊玩畫面操作');
  const exit = document.createElement(mystery ? 'button' : 'a');
  exit.className = 'ml-play-button';
  exit.textContent = '‹ 回遊戲館';
  if (mystery) {
    exit.type = 'button';
    exit.addEventListener('click',() => document.getElementById('back-to-games')?.click());
  } else exit.href = script.dataset.exit || '../';
  const label = document.createElement('span');
  label.className = 'ml-play-label';
  label.textContent = '沉浸遊玩';
  const full = document.createElement('button');
  full.className = 'ml-play-button';
  full.type = 'button';
  full.textContent = '全螢幕';
  full.hidden = !(root.requestFullscreen && document.fullscreenEnabled);
  full.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      // Device/browser did not allow native fullscreen; viewport mode is still active.
      full.hidden = true;
    }
  });
  document.addEventListener('fullscreenchange',() => {
    full.textContent = document.fullscreenElement ? '退出全螢幕' : '全螢幕';
  });
  bar.append(exit,label,full);
  surface.prepend(bar);
  surface.classList.add('ml-play-surface');

  const marked = new Set();
  function show(active) {
    root.classList.toggle('ml-immersive',active);
    if (!active) {
      delete root.dataset.mlKind;
      for (const node of marked) node.removeAttribute('data-ml-outside');
      marked.clear();
      if (document.fullscreenElement === root && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      return;
    }
    root.dataset.mlKind = mystery ? 'mystery' : 'standalone';
    if (!mystery) return; // Standalone headers may carry unique instructions.
    // Leave the original cover completely untouched while not in a case.
    for (let node=surface;node && node!==document.body;node=node.parentElement) {
      for (const sibling of node.parentElement.children) {
        if (sibling===node || ['SCRIPT','STYLE','LINK','DIALOG'].includes(sibling.tagName)) continue;
        sibling.setAttribute('data-ml-outside','');
        marked.add(sibling);
      }
    }
  }
  if (mystery) {
    new MutationObserver(() => show(!surface.hidden)).observe(surface,{attributes:true,attributeFilter:['hidden']});
    show(!surface.hidden);
  } else show(true);
})();
