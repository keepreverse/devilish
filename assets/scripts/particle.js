class Particle {
  constructor(x, y, size, speed) {
    this.x = x;
    this.y = y;
    this.i = 0;
    this.lifetime = 2;
    this.size = Math.random() * size;
    this.max_size = size;
    this.speed = speed * (this.size - size / 2);
    this.draw_shape = shapes.functions[Math.floor(Math.random() * shapes.functions.length)];
    this.tint = Math.random();
    this.blend = -1;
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
    ctx.globalAlpha = 1 - Math.abs(2 * this.i / this.lifetime - 1);
    ctx.beginPath();
    this.draw_shape(ctx, this.x, this.y, this.size);
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.color;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  draw_info(c) {

    c.beginPath();

    c.rect(this.x - this.max_size, this.y - this.max_size, this.max_size * 2, this.max_size * 2);

    c.lineWidth = 1;

    c.strokeStyle = "#fff";

    c.stroke();

    c.closePath();

    c.font = "7px monospace";

    let info = `${this.size.toFixed(2)} ${this.draw_shape.name}`;

    c.strokeText(info, this.x - this.max_size, this.y + this.max_size * 2 + 2); 

    c.beginPath();

    c.moveTo(this.x - this.max_size - 2, this.y - this.max_size - 1);

    c.lineTo(this.x - this.max_size - 2, this.y + this.max_size + 8);

    c.lineWidth = 2;

    c.strokeStyle = "#f00";

    c.stroke();

    c.closePath();

    c.beginPath();

    let y1 = this.y + this.max_size + 8;

    let y2 = this.y - this.max_size - 1;

    c.moveTo(this.x - this.max_size - 2, y1);

    c.lineTo(this.x - this.max_size - 2, y2 + (this.i / this.lifetime * (y1 - y2)));

    c.lineWidth = 2;

    c.strokeStyle = "#0f0";

    c.stroke();

    c.closePath();

  }

  is_alive() {

    return this.i < this.lifetime;

  }

}