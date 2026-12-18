function setupPointer(motion) {
  // Native cursor images follow the mouse even while the main thread is busy.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 36;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  // Every frame is one native cursor. No part of the point follows pointermove.
  const fine = matchMedia('(any-pointer: fine)');
  const root = document.documentElement;
  const frames = new Map();
  let hover = 0;
  let target = 0;
  let previous = 0;
  let timer = 0;

  function cursorImage(color, step, light) {
    const key = color + ':' + step + ':' + light;
    if (frames.has(key)) return frames.get(key);
    const mix = step / 8;
    const gradient = ctx.createRadialGradient(18, 18, 0, 18, 18, 6 + mix * 1.8);
    gradient.addColorStop(0, color);
    gradient.addColorStop(.42, color + 'ee');
    gradient.addColorStop(.68, color + '60');
    gradient.addColorStop(1, color + '00');
    ctx.clearRect(0, 0, 36, 36);
    ctx.globalAlpha = .8 + light * .025;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 36, 36);
    if (step) {
      const centre = ctx.createRadialGradient(18, 18, 0, 18, 18, 3.2);
      centre.addColorStop(0, '#0b060a');
      centre.addColorStop(.34, '#0b060ac0');
      centre.addColorStop(1, '#0b060a00');
      ctx.globalAlpha = mix;
      ctx.fillStyle = centre;
      ctx.fillRect(0, 0, 36, 36);
    }
    const image = 'url("' + canvas.toDataURL() + '") 18 18';
    frames.set(key, image);
    return image;
  }

  function refresh() {
    clearTimeout(timer);
    if (!fine.matches || document.hidden) return;
    const now = performance.now();
    const delta = Math.min(1, (now - previous) / 160);
    previous = now;
    hover += Math.sign(target - hover) * Math.min(delta, Math.abs(target - hover));
    if (motion.matches) hover = target;
    const light = motion.matches ? 8 : Math.round(4 + 4 * Math.cos(now * Math.PI / 1900));
    const step = Math.round(hover * hover * (3 - 2 * hover) * 8);
    const color = root.classList.contains('blue-theme') ? '#949bda' : '#ed3734';
    const image = cursorImage(color, step, light);
    if (root.style.getPropertyValue('--pointer') !== image) root.style.setProperty('--pointer', image);
    if (!motion.matches) timer = setTimeout(refresh, hover === target ? 120 : 18);
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse') return;
    const next = Number(Boolean(event.target.closest('a, button, input')));
    if (next === target) return;
    target = next;
    previous = performance.now();
    refresh();
  });
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
  fine.addEventListener('change', refresh);
  refresh();

  const layer = document.createElement('div');
  layer.className = 'pointer-effects';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  function makeDot() {
    const dot = document.createElement('i');
    layer.append(dot);
    return dot;
  }

  const trailDuration = 420;
  const trailInterval = 12;
  const trail = Array.from({ length: Math.ceil(trailDuration / trailInterval) }, makeDot);
  const splash = Array.from({ length: 12 }, makeDot);
  let next = 0;
  let lastTrail = -Infinity;
  let lastX = 0;
  let lastY = 0;

  function animateDot(dot, x, y, dx, dy, duration, opacity) {
    const origin = 'translate3d(' + x + 'px,' + y + 'px,0)';
    const end = 'translate3d(' + (x + dx) + 'px,' + (y + dy) + 'px,0)';
    dot.animate([
      { opacity, transform: origin },
      { opacity: 0, transform: end + (dx || dy ? ' scale(.4)' : ' scale(.72)') }
    ], { duration, easing: dx || dy ? 'ease-out' : 'linear' });
  }

  document.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse' || !fine.matches) return;
    const elapsed = event.timeStamp - lastTrail;
    if (elapsed < trailInterval) return;
    if (elapsed < trailDuration && Math.hypot(event.clientX - lastX, event.clientY - lastY) < 4) return;
    lastTrail = event.timeStamp;
    lastX = event.clientX;
    lastY = event.clientY;
    animateDot(trail[next], lastX, lastY, 0, 0, trailDuration, 0.36);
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
  return refresh;
}
