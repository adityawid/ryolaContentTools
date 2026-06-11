import type { Renderer, RendererConfig } from '../types';

export class WaveRenderer implements Renderer {
  render(ctx: CanvasRenderingContext2D, data: Float32Array, config: RendererConfig) {
    const { width, height, colors } = config;
    const centerY = height / 2;

    ctx.clearRect(0, 0, width, height);

    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();

    for (let i = 0; i < data.length; i++) {
      const x = (i / data.length) * width;
      const value = Math.max(-1, Math.min(1, data[i] * 2 - 1));
      const y = centerY + value * height * 0.4;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.strokeStyle = colors.secondary;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const x = (i / data.length) * width;
      const value = Math.max(-1, Math.min(1, data[i] * 2 - 1));
      const y = centerY + value * height * 0.3;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}
