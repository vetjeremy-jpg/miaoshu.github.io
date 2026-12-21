/* Show the album directory or the selected album, with shareable URLs. */
(() => {
  if (!document.body.classList.contains('gallery-page')) return;

  const preferenceKey = 'miaoshu-gallery-playback';
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem(preferenceKey)) || {}; } catch {}
  const savePreference = (key, value) => {
    preferences = {...preferences, [key]:value};
    try { localStorage.setItem(preferenceKey, JSON.stringify(preferences)); } catch {}
  };

  window.setupGalleryPhotoControls = (viewer, move) => {
    const bar = viewer.querySelector('.photo-viewer-bar');
    const shell = viewer.querySelector('.photo-viewer-shell');
    const stage = viewer.querySelector('.photo-viewer-stage');
    const image = stage.querySelector('img');
    const count = bar.querySelector('.photo-viewer-count');
    const story = viewer.querySelector('.photo-viewer-caption .photo-story');
    const hint = viewer.querySelector('.photo-viewer-hint');
    const captionToggle = document.createElement('button');
    captionToggle.type = 'button';
    captionToggle.className = 'photo-viewer-caption-toggle';
    const captionId = viewer.classList.contains('gallery-photo-viewer') ? 'cloud-photo-story' : 'gallery-photo-story';
    story.id ||= captionId;
    hint.id = captionId + '-hint';
    captionToggle.setAttribute('aria-controls', story.id);
    const applyCaption = (expanded, length) => {
      story.hidden = !expanded;
      hint.textContent = length < 2
        ? '按 F 進入全螢幕；按 Esc 或輕點畫面上緣返回，手機也可向下滑動。'
        : '點照片或按空白鍵播放／暫停 · 左右滑動或方向鍵換圖 · Home／End 跳到首張或末張 · 全螢幕按 Esc 返回，手機可向下滑或輕點上緣';
      hint.hidden = false;
      captionToggle.setAttribute('aria-expanded', String(expanded));
      captionToggle.textContent = expanded ? '隱藏說明' : '顯示說明';
    };
    const arrows = viewer.querySelectorAll('.photo-viewer-prev, .photo-viewer-next');
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'photo-viewer-play';
    play.textContent = '播放';
    play.setAttribute('aria-label', '播放照片');
    play.setAttribute('aria-pressed', 'false');
    play.setAttribute('aria-keyshortcuts', 'Space');
    const speed = document.createElement('select');
    speed.className = 'photo-viewer-speed';
    speed.setAttribute('aria-label', '照片播放速度');
    for (const seconds of [3, 5, 8]) {
      speed.add(new Option(seconds + ' 秒／張', String(seconds), seconds === 5, seconds === 5));
    }
    const more = document.createElement('details');
    more.className = 'photo-viewer-more';
    const moreToggle = document.createElement('summary');
    moreToggle.textContent = '更多';
    moreToggle.setAttribute('aria-label', '更多照片選項');
    const menu = document.createElement('div');
    menu.className = 'photo-viewer-more-panel';
    const labeled = (label, input) => {
      const field = document.createElement('label');
      const text = document.createElement('span');
      text.textContent = label;
      field.append(text, input);
      return field;
    };
    const speedField = labeled('播放速度', speed);
    more.append(moreToggle, menu);
    bar.insertBefore(more, bar.querySelector('.photo-viewer-close'));
    viewer.addEventListener('pointerdown', event => {
      if (more.open && !more.contains(event.target)) more.open = false;
    });
    viewer.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !more.open) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      more.open = false;
      moreToggle.focus({preventScroll: true});
    });
    const fullscreenButton = document.createElement('button');
    fullscreenButton.type = 'button';
    fullscreenButton.textContent = '全螢幕';
    fullscreenButton.setAttribute('aria-keyshortcuts', 'F');
    fullscreenButton.setAttribute('aria-pressed', 'false');
    fullscreenButton.setAttribute('aria-description', '電腦按 F 或 Esc，手機向下滑動或輕點畫面上緣，可返回控制列');
    fullscreenButton.className = 'photo-viewer-fullscreen';
    bar.insertBefore(fullscreenButton, bar.querySelector('.photo-viewer-close'));
    stage.tabIndex = -1;

    const immersiveClass = 'photo-viewer-immersive';
    const isImmersive = () => viewer.classList.contains(immersiveClass);
    let nativeFullscreen = false;
    const leaveImmersive = () => {
      viewer.classList.remove(immersiveClass);
      fullscreenButton.setAttribute('aria-pressed', 'false');
      if (document.fullscreenElement === shell) document.exitFullscreen().catch(() => {});
      if (viewer.open) fullscreenButton.focus({preventScroll: true});
    };
    fullscreenButton.addEventListener('click', () => {
      more.open = false;
      viewer.classList.add(immersiveClass);
      fullscreenButton.setAttribute('aria-pressed', 'true');
      stage.focus({preventScroll: true});
      if (document.fullscreenEnabled && shell.requestFullscreen) {
        shell.requestFullscreen({navigationUI: 'hide'}).catch(() => {
          // The expanded dialog still fills the viewport if fullscreen is unavailable.
        });
      }
    });
    document.addEventListener('fullscreenchange', () => {
      const wasNative = nativeFullscreen;
      nativeFullscreen = document.fullscreenElement === shell;
      if (wasNative && !nativeFullscreen && isImmersive()) leaveImmersive();
      if (nativeFullscreen && (!viewer.open || !isImmersive())) {
        document.exitFullscreen().catch(() => {});
      }
    });
    viewer.addEventListener('cancel', event => {
      if (!isImmersive()) return;
      event.preventDefault();
      leaveImmersive();
    });
    const controls = document.createElement('div');
    controls.className = 'photo-viewer-controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '照片播放控制');
    arrows[0].textContent = '上一張';
    arrows[0].setAttribute('aria-keyshortcuts', 'ArrowLeft');
    arrows[1].textContent = '下一張';
    arrows[1].setAttribute('aria-keyshortcuts', 'ArrowRight');
    const jump = document.createElement('select');
    jump.className = 'photo-viewer-jump';
    jump.setAttribute('aria-label', '跳到指定照片');
    const jumpField = labeled('跳到照片', jump);
    menu.append(jumpField, speedField, captionToggle);
    controls.append(arrows[0], play, arrows[1]);
    stage.after(controls);
    hint.textContent =
      '點照片或按空白鍵播放／暫停 · 左右滑動或方向鍵換圖 · Home／End 跳到首張或末張 · 全螢幕按 Esc 返回，手機可向下滑或輕點上緣';

    let albumLength, photoIndex;
    captionToggle.addEventListener('click', () => {
      const expanded = captionToggle.getAttribute('aria-expanded') !== 'true';
      savePreference('caption', expanded);
      applyCaption(expanded, albumLength);
    });
    let playing = false;
    let timer;
    let touch;
    let touchGestureActive = false;
    const retry = viewer.querySelector('.photo-viewer-retry, .photo-viewer-reload');
    const clearPlaybackTimer = () => {
      clearTimeout(timer);
      timer = undefined;
    };
    const schedule = () => {
      if (!playing || !viewer.open || document.hidden || timer ||
          (retry.hidden && (image.hidden || !image.complete || !image.naturalWidth))) return;
      timer = setTimeout(() => {
        timer = undefined;
        if (!playing || !viewer.open || document.hidden) return;
        move(1);
        schedule();
      }, Number(speed.value) * 1000);
    };
    const stop = () => {
      playing = false;
      clearPlaybackTimer();
      play.textContent = '播放';
      play.setAttribute('aria-label', '播放照片');
      play.setAttribute('aria-pressed', 'false');
      count.setAttribute('aria-live', 'polite');
    };
    const toggle = (remember = true) => {
      if (play.hidden) return;
      if (playing) {
        stop();
        if (remember) savePreference('playing', false);
        return;
      }
      playing = true;
      play.textContent = '暫停';
      play.setAttribute('aria-label', '暫停照片播放');
      play.setAttribute('aria-pressed', 'true');
      count.setAttribute('aria-live', 'off');
      if (remember) savePreference('playing', true);
      schedule();
    };
    const step = offset => {
      if (play.hidden) return;
      clearPlaybackTimer();
      move(offset);
      schedule();
    };

    jump.addEventListener('change', () => step(Number(jump.value) - photoIndex));
    speed.addEventListener('change', () => {
      savePreference('speed', speed.value);
      clearPlaybackTimer();
      schedule();
    });
    play.addEventListener('click', toggle);
    image.addEventListener('click', toggle);
    image.addEventListener('load', () => queueMicrotask(schedule));
    retry.addEventListener('click', () => {
      clearPlaybackTimer();
      queueMicrotask(schedule);
    });
    new MutationObserver(() => {
      if (retry.hidden || !image.hidden) return;
      schedule();
      if (isImmersive()) {
        leaveImmersive();
        retry.focus({preventScroll: true});
      }
    }).observe(retry, {attributes: true, attributeFilter: ['hidden']});
    arrows[0].addEventListener('click', () => step(-1));
    arrows[1].addEventListener('click', () => step(1));
    viewer.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('select')) return;
      if (event.key.toLowerCase() === 'f' && !event.repeat) {
        event.preventDefault();
        if (isImmersive()) leaveImmersive();
        else fullscreenButton.click();
        return;
      }
      if (event.key === 'Escape' && isImmersive()) {
        event.preventDefault();
        leaveImmersive();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
      }
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        const target = event.key === 'Home' ? 0 : albumLength - 1;
        if (photoIndex !== target) step(target - photoIndex);
        return;
      }
      if (event.code === 'Space' && !event.target.closest('button, a')) {
        event.preventDefault();
        if (!event.repeat) toggle();
      }
    });
    viewer.addEventListener('close', () => {
      more.open = false;
      stop();
      if (isImmersive()) leaveImmersive();
      touch = null;
      touchGestureActive = false;
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearPlaybackTimer();
      else schedule();
    });
    stage.addEventListener('touchstart', event => {
      if (event.touches.length !== 1) {
        touch = null;
        touchGestureActive = true;
        clearPlaybackTimer();
        return;
      }
      if (event.target.closest('button')) {
        touch = null;
        return;
      }
      touch = event.touches[0];
      touchGestureActive = true;
      clearPlaybackTimer();
    }, {passive: true});
    stage.addEventListener('touchmove', event => {
      if (event.touches.length !== 1) {
        touch = null;
        touchGestureActive = true;
        clearPlaybackTimer();
      }
    }, {passive: true});
    viewer.addEventListener('touchcancel', event => {
      touch = null;
      if (event.touches.length) {
        touchGestureActive = true;
        clearPlaybackTimer();
        return;
      }
      if (touchGestureActive) {
        touchGestureActive = false;
        schedule();
      }
    }, {passive: true});
    viewer.addEventListener('touchend', event => {
      if (event.touches.length) return;
      const start = touch;
      const resumeAfterGesture = touchGestureActive;
      touch = null;
      touchGestureActive = false;
      if (!start) {
        if (resumeAfterGesture) schedule();
        return;
      }
      const point = Array.from(event.changedTouches).find(item => item.identifier === start.identifier);
      if (!point) {
        if (resumeAfterGesture) schedule();
        return;
      }
      const dx = point.clientX - start.clientX;
      const dy = point.clientY - start.clientY;
      const tapsTopEdge = start.clientY - stage.getBoundingClientRect().top <= 48 &&
        Math.abs(dx) < 12 && Math.abs(dy) < 12;
      const swipesDown = dy >= 65 && dy > 1.5 * Math.abs(dx);
      if (isImmersive() && (tapsTopEdge || swipesDown)) {
        if (event.cancelable) event.preventDefault();
        leaveImmersive();
        if (resumeAfterGesture) schedule();
        return;
      }
      if (play.hidden || Math.abs(dx) < 45 || Math.abs(dx) <= 1.5 * Math.abs(dy)) {
        if (resumeAfterGesture) schedule();
        return;
      }
      if (event.cancelable) event.preventDefault();
      step(dx < 0 ? 1 : -1);
    }, {passive: false});

    const setIndex = index => {
      photoIndex = index;
      jump.value = String(index);
    };
    const reset = (titles, index) => {
      const length = titles.length;
      stop();
      play.hidden = length < 2;
      more.open = false;
      speedField.hidden = length < 2;
      jumpField.hidden = length < 2;
      controls.hidden = length < 2;
      image.classList.toggle('photo-viewer-clickable', length > 1);
      jump.replaceChildren(...titles.map((title, position) => {
        const name = title.trim().replace(/^\d+\s*[｜|]\s*/, '');
        const number = '第 ' + (position + 1) + ' 張';
        return new Option(name ? number + ' · ' + name : number, String(position));
      }));
      albumLength = length;
      setIndex(index);
      applyCaption(preferences.caption !== false, length);
      speed.value = ['3','5','8'].includes(preferences.speed) ? preferences.speed : '5';
      for (const arrow of arrows) arrow.hidden = length < 2;
      (play.hidden ? viewer.querySelector('.photo-viewer-close') : play).focus({preventScroll: true});
      if (!play.hidden && preferences.playing !== false) toggle(false);
    };
    return {reset, setIndex};
  };

  const main = document.querySelector('main');
  const directory = main.querySelector('.intro');
  const controls = main.querySelector('.gallery-album-controls');
  const back = controls.querySelector('button');
  const cards = directory.querySelector('.series-grid');
  let activeAlbum;
  let directoryScroll = 0;
  let returnLink;

  const normalizeAlbumHash = () => {
    const hash = location.hash;
    if (!hash.startsWith('#degoo-')) return;
    const target = hash === '#degoo-album' ? '#snow-sword' : '#album-' + hash.slice(7);
    history.replaceState(history.state, '', target);
  };
  const show = ({focus = false, restore = true} = {}) => {
    normalizeAlbumHash();
    const heading = document.getElementById(location.hash.slice(1));
    const album = heading?.matches('.collection-heading') ? heading.parentElement : null;
    const previousAlbum = activeAlbum;
    if (previousAlbum !== album) document.querySelector('.photo-viewer[open]')?.close();
    if (album && !previousAlbum) directoryScroll = scrollY;
    activeAlbum = album;
    directory.hidden = !!album;
    controls.hidden = !album;
    for (const section of main.querySelectorAll(':scope > .gallery')) {
      section.hidden = section !== album;
    }
    if (previousAlbum === album) return;
    if (album) {
      album.dispatchEvent(new Event('gallery:open-album'));
      const firstPhoto = album.querySelector('figure > a');
      const firstImage = firstPhoto?.querySelector('img');
      if (firstImage) {
        firstImage.fetchPriority = 'high';
        firstImage.loading = 'eager';
      }
      if (firstPhoto && !heading.querySelector('.gallery-start')) {
        const start = document.createElement('button');
        start.className = 'gallery-start';
        start.type = 'button';
        start.textContent = album.querySelectorAll('figure > a').length > 1 ? '從第一張開始' : '放大觀看';
        start.addEventListener('click', () => {
          start.focus({preventScroll: true});
          firstPhoto.click();
        });
        heading.append(start);
        const note = document.createElement('p');
        note.className = 'gallery-story-note gallery-reading-note';
        note.textContent = '點照片可放大觀看。';
        heading.after(note);
      }
      const header = document.querySelector('.top');
      const offset = Math.max(0, header?.getBoundingClientRect().bottom || 0) + 12;
      window.scrollTo({top: Math.max(0, scrollY + heading.getBoundingClientRect().top - offset), behavior: 'instant'});
      const title = heading.querySelector('h2');
      if (title) {
        title.tabIndex = -1;
        if (focus) title.focus({preventScroll: true});
      }
    } else if (previousAlbum) {
      window.scrollTo({top: restore ? directoryScroll : 0, behavior: 'instant'});
      const cover = returnLink && cards.contains(returnLink) ? returnLink :
        [...cards.querySelectorAll('a')].find(link => link.hash.slice(1) === previousAlbum.querySelector('.collection-heading')?.id);
      if (focus) ((restore && cover) || directory.querySelector('h1'))?.focus({preventScroll: true});
    }
  };

  directory.querySelector('h1').tabIndex = -1;
  document.body.classList.add('gallery-directory-enabled');
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !directory.contains(link) || link.target || event.defaultPrevented ||
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    if (!document.getElementById(url.hash.slice(1))?.matches('.collection-heading')) return;
    event.preventDefault();
    returnLink = link;
    history.pushState({galleryDirectory: true}, '', url.hash);
    show({focus: true});
  });
  back.addEventListener('click', () => {
    if (history.state?.galleryDirectory) {
      history.back();
      return;
    }
    history.replaceState(history.state, '', location.pathname + location.search);
    show({focus: true, restore: false});
  });
  addEventListener('hashchange', () => show({focus: true}));
  document.addEventListener('gallery:albums-ready', () => show());
  show();
})();
