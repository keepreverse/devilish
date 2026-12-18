function setupPointer(motion) {
  // Native cursor images follow the mouse even while the main thread is busy.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function cursorImage(color, radius) {
    ctx.clearRect(0, 0, 32, 32);
    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(0.16, color + 'ee');
    gradient.addColorStop(0.33, color + '9c');
    gradient.addColorStop(0.56, color + '3d');
    gradient.addColorStop(0.78, color + '12');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 32, 32);
    return 'url("' + canvas.toDataURL() + '") 16 16';
  }

  const root = document.documentElement;
  for (const [theme, color] of [['red', '#ed3734'], ['blue', '#949bda']]) {
    root.style.setProperty('--' + theme + '-cursor', cursorImage(color, 9));
    root.style.setProperty('--' + theme + '-link', cursorImage(color, 13));
  }

  const fine = matchMedia('(any-pointer: fine)');
  const layer = document.createElement('div');
  layer.className = 'pointer-effects';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  function makeDot() {
    const dot = document.createElement('i');
    layer.append(dot);
    return dot;
  }

  const trail = Array.from({ length: 16 }, makeDot);
  const splash = Array.from({ length: 12 }, makeDot);
  let next = 0;
  let previous = -Infinity;

  function animateDot(dot, x, y, dx, dy, duration, opacity) {
    const origin = 'translate3d(' + x + 'px,' + y + 'px,0)';
    const end = 'translate3d(' + (x + dx) + 'px,' + (y + dy) + 'px,0)';
    dot.animate([
      { opacity, transform: origin },
      { opacity: 0, transform: end + (dx ? ' scale(.4)' : ' scale(2)') }
    ], { duration, easing: 'ease-out' });
  }

  document.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse' || !fine.matches) return;
    if (event.timeStamp - previous < 26) return;
    previous = event.timeStamp;
    animateDot(trail[next], event.clientX, event.clientY, 0, 0, 310, 0.24);
    next = (next + 1) % trail.length;
  }, { passive: true });

  document.addEventListener('pointerdown', event => {
    if (motion.matches || event.button !== 0 || event.pointerType !== 'mouse') return;
    for (const dot of splash) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 35 + Math.random() * 22;
      animateDot(dot, event.clientX, event.clientY,
        Math.cos(angle) * radius, Math.sin(angle) * radius, 480, 0.95);
    }
  }, { passive: true });
}
