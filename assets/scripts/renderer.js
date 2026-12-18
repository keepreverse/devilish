function setupParticles(canvas, motion, coarsePointer, wasBlue) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setTheme() {} };

  const info = document.getElementById('renderer-info');
  const status = document.getElementById('renderer-status');
  const particles = [];
  const pointer = { x: 0, y: 0 };
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let spawn = 0;
  let lastDebug = 0;
  let fps = 60;
  let blue = wasBlue;
  let blend = Number(blue);
  let rain = [];
  let paused = false;
  let debug = false;
  let particleInfo = false;
  let drawing = true;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    // Bound the backing buffer on high-density phones and 4K monitors.
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000 / Math.max(1, width * height)));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    pointer.x = width / 2;
    pointer.y = height / 2;

    if (!frame && !motion.matches) drawParticles(0);
  }

  function addParticle() {
    const coarse = coarsePointer.matches;
    particles.push(new Particle(
      Math.random() * width, Math.random() * height,
      coarse ? 5 : 10, coarse ? 0.4 : 0.2
    ));
  }

  function drawRain(now) {
    ctx.strokeStyle = blue ? '#9097d5' : '#cd2826';
    for (let index = rain.length - 1; index >= 0; index--) {
      const drop = rain[index];
      const t = (now - drop.start) / drop.duration;
      if (t >= 1) {
        rain.splice(index, 1);
        continue;
      }
      if (t < 0) continue;
      const distance = t * t * (3 - 2 * t);
      const x = (drop.x - distance * 0.8) * width;
      const y = (drop.y + distance * 0.8) * height;
      ctx.globalAlpha = Math.sin(Math.PI * t) * 0.8;
      ctx.lineWidth = drop.weight;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - drop.length, y + drop.length);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  }

  function drawParticles(seconds) {
    ctx.clearRect(0, 0, width, height);
    if (!drawing) return;

    for (let index = particles.length - 1; index >= 0; index--) {
      const particle = particles[index];
      particle.animate(seconds, pointer.x, pointer.y, width, height);

      if (!particle.is_alive()) {
        particles.splice(index, 1);
      } else {
        particle.draw(ctx, blend);
        if (particleInfo) particle.draw_info(ctx);
      }
    }
  }

  function draw(now) {
    if (previous && now - previous < 1000 / 65) {
      frame = requestAnimationFrame(draw);
      return;
    }
    const seconds = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
    previous = now;

    if (!paused && drawing) {
      // The old setup started the emitter twice. Keep its visible density with one clock.
      spawn += seconds * (coarsePointer.matches ? 16 : 60);
      while (spawn >= 1) {
        addParticle();
        spawn--;
      }
    }

    const step = seconds / 0.42;
    blend = blue ? Math.min(1, blend + step) : Math.max(0, blend - step);
    drawParticles(paused ? 0 : seconds);
    if (rain.length) drawRain(now);

    if (debug && seconds > 0) {
      fps += (1 / seconds - fps) * 0.15;
      if (now - lastDebug >= 150) {
        info.textContent = Math.round(fps) + ' fps @ ' + width + '×' + height;
        status.textContent = (paused ? '[PAUSED] ' : '') +
          (particleInfo ? '[PARTICLES INFO] ' : '') + (drawing ? '' : '[DRAWING OFF] ') +
          'mouse: [' + Math.round(pointer.x) + ', ' + Math.round(pointer.y) + '] | particles: ' + particles.length;
        lastDebug = now;
      }
    }

    frame = requestAnimationFrame(draw);
  }

  function updateLoop() {
    if (motion.matches || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      rain = [];
      blend = Number(blue);
      if (motion.matches) ctx.clearRect(0, 0, width, height);
    } else if (!frame) {
      frame = requestAnimationFrame(draw);
    }
  }

  function handleKey(event) {
    if (event.code === 'Space') paused = !paused;
    if (event.code === 'KeyQ') {
      debug = !debug;
      if (!debug) info.textContent = status.textContent = '';
    }
    if (event.code === 'KeyW') particleInfo = !particleInfo;
    if (event.code === 'KeyE') drawing = !drawing;
  }

  function setTheme(isBlue) {
    blue = isBlue;
    if (motion.matches) {
      blend = Number(blue);
      return;
    }
    const now = performance.now();
    rain = Array.from({ length: coarsePointer.matches ? 24 : 54 }, () => ({
      x: 0.35 + Math.random() * 0.95,
      y: Math.random() * 0.58 - 0.2,
      length: 10 + Math.random() * 12,
      weight: 1 + Math.random() * 2,
      duration: 680 + Math.random() * 380,
      start: now + Math.random() * 140
    }));
  }

  document.addEventListener('pointermove', event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }, { passive: true });

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', updateLoop);
  motion.addEventListener('change', updateLoop);

  resize();
  if (!motion.matches) {
    const initialPopulation = coarsePointer.matches ? 8 : 30;
    for (let index = 0; index < initialPopulation; index++) addParticle();
  }
  updateLoop();
  return { setTheme, handleKey };
}
