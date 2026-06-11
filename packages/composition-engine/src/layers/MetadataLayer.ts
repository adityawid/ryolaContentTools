import type { Layer } from '../Compositor';
import type { MetadataConfig } from '@spectrum/shared';

export class MetadataLayer implements Layer {
  private config: MetadataConfig;

  constructor(config: MetadataConfig) {
    this.config = config;
  }

  update(config: MetadataConfig) {
    this.config = config;
  }

  render(ctx: CanvasRenderingContext2D, _data: Float32Array) {
    const { width } = ctx.canvas;

    ctx.save();

    if (this.config.shadow > 0) {
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = this.config.shadow;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    const y = ctx.canvas.height - 100;

    if (this.config.title) {
      ctx.font = `bold ${this.config.fontSize}px ${this.config.fontFamily}`;
      ctx.fillStyle = this.config.color;
      ctx.fillText(this.config.title, width / 2, y);
    }

    if (this.config.artist) {
      ctx.font = `${Math.floor(this.config.fontSize * 0.7)}px ${this.config.fontFamily}`;
      ctx.fillStyle = this.config.color;
      ctx.globalAlpha = 0.8;
      ctx.fillText(this.config.artist, width / 2, y + this.config.fontSize + 8);
      ctx.globalAlpha = 1;
    }

    if (this.config.album) {
      ctx.font = `${Math.floor(this.config.fontSize * 0.55)}px ${this.config.fontFamily}`;
      ctx.fillStyle = this.config.color;
      ctx.globalAlpha = 0.6;
      ctx.fillText(
        this.config.album,
        width / 2,
        y + this.config.fontSize + 8 + Math.floor(this.config.fontSize * 0.7) + 8,
      );
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}
