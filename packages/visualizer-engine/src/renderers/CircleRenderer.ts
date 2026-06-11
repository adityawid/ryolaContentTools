import type { Renderer, RendererConfig } from '../types';

export class CircleRenderer implements Renderer {
  private barCount = 64;

  setBarCount(count: number) {
    this.barCount = Math.max(8, Math.min(128, count));
  }

  render(ctx: CanvasRenderingContext2D, data: Float32Array, config: RendererConfig) {
    const { width, height, colors } = config;
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(width, height) * 0.3;
    const angleStep = (Math.PI * 2) / this.barCount;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < this.barCount && i < data.length; i++) {
      const value = Math.max(0, Math.min(1, data[i]));
      const barLength = value * radius * 0.8;
      const angle = i * angleStep - Math.PI / 2;

      const x1 = cx + Math.cos(angle) * radius;
      const y1 = cy + Math.sin(angle) * radius;
      const x2 = cx + Math.cos(angle) * (radius + barLength);
      const y2 = cy + Math.sin(angle) * (radius + barLength);

      ctx.strokeStyle = i % 3 === 0 ? colors.primary : i % 3 === 1 ? colors.secondary : colors.tertiary;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }
}
