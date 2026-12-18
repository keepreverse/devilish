(() => {
  const root = document.documentElement;
  const switchButton = document.getElementById('reality-switch-btn');
  const card = document.querySelector('.container');
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let blue = root.classList.contains('blue-theme');
  let activeSlide = null;

  const particles = setupParticles(document.getElementById('canvas-background'), motion, blue);
  const player = setupPlayer(blue ? 'blue' : 'red', motion);
  const refreshPointer = setupPointer(motion);

  function fitLayout() {
    const widthScale = 0.62 + innerWidth / 3000;
    const heightScale = 0.56 + innerHeight / 2000;
    const scale = Math.max(0.72, Math.min(0.94, widthScale, heightScale));
    root.style.setProperty('--ui-scale', scale.toFixed(3));
  }
  fitLayout();
  window.addEventListener('resize', fitLayout, { passive: true });

  function updateControls() {
    switchButton.setAttribute('aria-pressed', String(blue));
    themeColor.content = blue ? '#101121' : '#17090b';
  }

  function switchReality() {
    blue = !blue;
    root.classList.toggle('blue-theme', blue);
    refreshPointer();
    updateControls();
    particles.setTheme(blue);
    try { localStorage.setItem('preferredTheme', blue ? 'blue' : 'red'); } catch {}

    // Independent translation leaves the responsive centering and scale intact.
    if (!motion.matches && !activeSlide) {
      const travel = Math.min(innerWidth * 0.44, 280);
      const slide = card.animate([
        { translate: '0px', opacity: 1, easing: 'cubic-bezier(.42,0,.68,.45)' },
        { translate: -travel + 'px', opacity: 0, offset: 0.4 },
        { translate: travel + 'px', opacity: 0, offset: 0.401, easing: 'cubic-bezier(.22,.72,.24,1)' },
        { translate: '0px', opacity: 1 }
      ], { duration: 620 });
      activeSlide = slide;
      slide.onfinish = slide.oncancel = () => { activeSlide = null; };
    }

    player.setTheme(blue ? 'blue' : 'red');
  }

  switchButton.addEventListener('click', switchReality);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || event.isComposing) return;
    if (event.code === 'KeyR') switchReality();
    else if (event.code === 'Space' && !event.target.closest('button, a, input, textarea, select, [contenteditable]')) {
      event.preventDefault();
      particles.togglePause?.();
    }
  });

  motion.addEventListener('change', () => {
    if (motion.matches) activeSlide?.cancel();
  });

  updateControls();
  const loader = document.getElementById('preloader');
  Promise.allSettled(loader.getAnimations().map(animation => animation.finished))
    .then(() => loader.remove());
})();
