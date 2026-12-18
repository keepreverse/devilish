function setupParticles(canvas, motion, wasBlue) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setTheme() {}, togglePause() {} };

  const particles = [];
  const pointer = { x: 0, y: 0, active: false };
  let width = 0;
  let height = 0;
  let frame = 0;
  let previous = 0;
  let spawn = 0;
  let maxParticles = 0;
  let particleSize = 0;
  let rainCount = 0;
  let blue = wasBlue;
  let blend = Number(blue);
  let rain = [];
  let paused = false;

  function resize() {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    const oldWidth = width;
    const oldHeight = height;
    width = canvas.clientWidth;
    height = canvas.clientHeight;

    // Count follows visible CSS area, while the short side limits each shape.
    const area = width * height;
    maxParticles = Math.min(120, Math.max(12, Math.round(area / 14500)));
    particleSize = Math.min(9, Math.max(3, Math.min(width, height) / 100));
    rainCount = Math.round(8 + maxParticles * 0.35);
    particles.length = Math.min(particles.length, maxParticles);
    rain.length = Math.min(rain.length, rainCount);
    for (const particle of particles) {
      particle.x *= width / oldWidth;
      particle.y *= height / oldHeight;
      particle.resize(particleSize);
    }

    // Bound the backing buffer on high-density phones and 4K monitors.
    const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3200000 / Math.max(1, width * height)));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density, 0, 0, density, 0, 0);

    if (!frame && !motion.matches) drawParticles(0);
  }

  function addParticle() {
    particles.push(new Particle(
      Math.random() * width, Math.random() * height,
      particleSize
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
    const response = 1 - Math.exp(-seconds / 0.11);
    const strength = pointer.active ? Math.min(0.5, 360 / width) : 0;
    const offsetX = (pointer.x - width / 2) * strength;
    const offsetY = (pointer.y - height / 2) * strength;

    for (let index = particles.length - 1; index >= 0; index--) {
      const particle = particles[index];
      particle.animate(seconds, offsetX, offsetY, response);

      if (!particle.is_alive()) {
        particles.splice(index, 1);
      } else {
        particle.draw(ctx, blend);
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

    if (!paused) {
      spawn += seconds * maxParticles / Particle.lifetime;
      while (spawn >= 1) {
        if (particles.length < maxParticles) addParticle();
        spawn--;
      }
    }

    const step = seconds / 0.42;
    blend = blue ? Math.min(1, blend + step) : Math.max(0, blend - step);
    drawParticles(paused ? 0 : seconds);
    if (rain.length) drawRain(now);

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

  function togglePause() {
    paused = !paused;
  }

  function setTheme(isBlue) {
    blue = isBlue;
    if (motion.matches) {
      blend = Number(blue);
      return;
    }
    const now = performance.now();
    rain = Array.from({ length: rainCount }, () => ({
      x: 0.35 + Math.random() * 0.95,
      y: Math.random() * 0.58 - 0.2,
      length: (1.2 + Math.random() * 1.3) * particleSize,
      weight: 0.75 + Math.random() * particleSize / 5,
      duration: 680 + Math.random() * 380,
      start: now + Math.random() * 140
    }));
  }

  function followPointer(event) {
    if (!event.isPrimary) return;
    pointer.active = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  }

  function releasePointer() {
    pointer.active = false;
  }

  document.addEventListener('pointermove', followPointer, { passive: true });
  document.addEventListener('pointerdown', followPointer, { passive: true });
  document.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch' && event.isPrimary) releasePointer();
  });
  document.addEventListener('pointercancel', releasePointer);
  document.documentElement.addEventListener('pointerleave', releasePointer);
  window.addEventListener('blur', releasePointer);

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', updateLoop);
  motion.addEventListener('change', updateLoop);

  resize();
  if (!motion.matches) {
    const initialPopulation = Math.floor(maxParticles / 4);
    for (let index = 0; index < initialPopulation; index++) addParticle();
  }
  updateLoop();
  return { setTheme, togglePause };
}
