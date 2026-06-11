import type { Renderer, RendererConfig } from '../types';

export class BarsRenderer implements Renderer {
  private barCount = 64;
  private spacing = 2;

  setBarCount(count: number) {
    this.barCount = Math.max(8, Math.min(128, count));
  }

  setSpacing(spacing: number) {
    this.spacing = spacing;
  }

  render(ctx: CanvasRenderingContext2D, data: Float32Array, config: RendererConfig) {
    const { width, height, colors } = config;
    const barWidth = (width - (this.barCount - 1) * this.spacing) / this.barCount;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < this.barCount && i < data.length; i++) {
      const value = Math.max(0, Math.min(1, data[i]));
      const barHeight = value * height * 0.8;
      const x = i * (barWidth + this.spacing);
      const y = height - barHeight;

      const gradient = ctx.createLinearGradient(x, y, x, height);
      gradient.addColorStop(0, colors.primary);
      gradient.addColorStop(0.5, colors.secondary);
      gradient.addColorStop(1, colors.tertiary);

      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, barWidth, barHeight);
    }
  }
}
