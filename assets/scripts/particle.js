class Particle {
  static lifetime = 2;

  constructor(x, y, size) {
    this.x = x;
    this.y = y;
    this.i = 0;
    this.depth = Math.random();
    const angle = Math.random() * Math.PI * 2;
    const drift = 5 + this.depth * 9;
    this.vx = this.driftX = Math.cos(angle) * drift;
    this.vy = this.driftY = Math.sin(angle) * drift;
    this.resize(size);
    this.draw_shape = shapes.functions[Math.floor(Math.random() * shapes.functions.length)];
    this.tint = Math.random();
    this.blend = -1;
  }

  resize(size) {
    this.size = size * (0.18 + this.depth * 0.82);
  }

  animate(seconds, pointer, response) {
    this.i += seconds;
    const dx = pointer.x - this.x;
    const dy = pointer.y - this.y;
    // Slow down near the pointer, and cap the speed of distant particles.
    const pull = pointer.active
      ? (0.32 + this.depth * 0.56) * pointer.range /
        Math.sqrt(pointer.range * pointer.range + dx * dx + dy * dy)
      : 0;
    this.vx += (this.driftX + dx * pull - this.vx) * response;
    this.vy += (this.driftY + dy * pull - this.vy) * response;
    this.x += this.vx * seconds;
    this.y += this.vy * seconds;
  }

  draw(ctx, blend) {
    if (blend !== this.blend) {
      const red = Math.round(191 - 99 * blend);
      const green = Math.round((23 + this.tint * 12) * (1 - blend) + 99 * blend);
      const blue = Math.round(26 + 139 * blend);
      this.color = 'rgb(' + red + ',' + green + ',' + blue + ')';
      this.blend = blend;
    }
    ctx.globalAlpha = 1 - Math.abs(2 * this.i / Particle.lifetime - 1);
    ctx.beginPath();
    this.draw_shape(ctx, this.x, this.y, this.size);
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.color;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  is_alive() {
    return this.i < Particle.lifetime;
  }
}
