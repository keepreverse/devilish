class Particle {
  static lifetime = 2;

  constructor(x, y, size) {
    this.x = x;
    this.y = y;
    this.i = 0;
    this.depth = Math.random();
    this.speed = 2 * (this.depth - 0.5);
    this.resize(size);
    this.draw_shape = shapes.functions[Math.floor(Math.random() * shapes.functions.length)];
    this.tint = Math.random();
    this.blend = -1;
  }

  resize(size) {
    this.size = size * (0.18 + this.depth * 0.82);
  }

  animate(seconds, mouseX, mouseY, width, height) {
    this.i += seconds;
    const distance = seconds * this.speed * (width < 768 ? 0.7 : 0.3);
    this.x += (mouseX - width / 2) * distance;
    this.y += (mouseY - height / 2) * distance;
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
