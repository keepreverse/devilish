function setupPointer(motion) {
  // Native cursor images follow the mouse even while the main thread is busy.
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 36;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Keep the native hotspot identical across controls. The translucent centre
  // lets the animated point beneath it change colour without swapping cursors.
  function cursorImage(color) {
    ctx.clearRect(0, 0, 36, 36);
    const gradient = ctx.createRadialGradient(18, 18, 0, 18, 18, 9);
    gradient.addColorStop(0, color + (motion.matches ? 'ff' : '30'));
    gradient.addColorStop(.33, color + '88');
    gradient.addColorStop(.62, color + '35');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 36, 36);
    return 'url("' + canvas.toDataURL() + '") 18 18';
  }

  function setCursors() {
    const style = document.documentElement.style;
    style.setProperty('--red-cursor', cursorImage('#ed3734'));
    style.setProperty('--blue-cursor', cursorImage('#949bda'));
  }
  setCursors();
  motion.addEventListener('change', setCursors);

  const fine = matchMedia('(any-pointer: fine)');
  const layer = document.createElement('div');
  layer.className = 'pointer-effects';
  layer.setAttribute('aria-hidden', 'true');
  document.body.append(layer);

  const aura = document.createElement('div');
  aura.className = 'pointer-aura';
  aura.hidden = true;
  layer.append(aura);

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'mouse') {
      aura.classList.toggle('interactive', Boolean(event.target.closest('a, button, input')));
    }
  });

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
    aura.style.translate = event.clientX + 'px ' + event.clientY + 'px';
    if (event.timeStamp - previous < 16) return;
    previous = event.timeStamp;
    animateDot(trail[next], event.clientX, event.clientY, 0, 0, 245, 0.21);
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
