function setupPointer(motion) {
  // Native cursor images follow the mouse even while the main thread is busy.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 36;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  function cursorImage(color, hover) {
    ctx.clearRect(0, 0, 36, 36);
    const radius = (hover ? 13 : 9) * 1.25;
    const gradient = ctx.createRadialGradient(18, 18, 0, 18, 18, radius);
    if (hover) {
      gradient.addColorStop(0, '#050408');
      gradient.addColorStop(.14, '#0c080f');
      gradient.addColorStop(.35, color + 'e8');
      gradient.addColorStop(.51, color + '80');
    } else {
      gradient.addColorStop(0, color);
      gradient.addColorStop(.16, color + 'ee');
      gradient.addColorStop(.33, color + '9c');
      gradient.addColorStop(.56, color + '3d');
    }
    gradient.addColorStop(.78, color + '12');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 36, 36);
    return 'url("' + canvas.toDataURL() + '") 18 18';
  }

  const root = document.documentElement;
  for (const [theme, color] of [['red', '#ed3734'], ['blue', '#949bda']]) {
    root.style.setProperty('--' + theme + '-cursor', cursorImage(color, false));
    root.style.setProperty('--' + theme + '-link', cursorImage(color, true));
  }

  const fine = matchMedia('(any-pointer: fine)');
  const layer = document.createElement('div');
  layer.className = 'pointer-effects';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  // Only the light pulses. The OS positions the actual pointer.
  const aura = document.createElement('div');
  aura.className = 'pointer-aura';
  aura.hidden = true;
  layer.append(aura);

  function hideAura() {
    aura.hidden = true;
  }
  document.documentElement.addEventListener('pointerleave', hideAura);
  window.addEventListener('blur', hideAura);
  motion.addEventListener('change', hideAura);
  fine.addEventListener('change', hideAura);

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
    if (aura.hidden) aura.hidden = false;
    aura.style.transform = 'translate3d(' + event.clientX + 'px,' + event.clientY + 'px,0)';
    if (event.timeStamp - previous < 16) return;
    previous = event.timeStamp;
    animateDot(trail[next], event.clientX, event.clientY, 0, 0, 190, 0.21);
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
