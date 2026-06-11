import type { Renderer, RendererConfig } from '../types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
}

export class ParticleRenderer implements Renderer {
  private particles: Particle[] = [];

  render(ctx: CanvasRenderingContext2D, data: Float32Array, config: RendererConfig) {
    const { width, height, colors } = config;

    ctx.clearRect(0, 0, width, height);

    const colors_arr = [colors.primary, colors.secondary, colors.tertiary];
    const avgValue = data.reduce((a, b) => a + b, 0) / data.length;

    if (avgValue > 0.05) {
      const count = Math.floor(avgValue * 10);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = avgValue * 3;
        this.particles.push({
          x: width / 2,
          y: height / 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 4 + 1,
          color: colors_arr[Math.floor(Math.random() * colors_arr.length)],
          life: 1,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05;
      p.life -= 0.02;

      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }
}
