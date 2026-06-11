import type { Layer } from '../Compositor';
import type { AlbumCoverConfig } from '@spectrum/shared';

export class AlbumCoverLayer implements Layer {
  private config: AlbumCoverConfig;
  private image: HTMLImageElement | null = null;

  constructor(config: AlbumCoverConfig) {
    this.config = config;
    this.loadImage();
  }

  update(config: AlbumCoverConfig) {
    this.config = config;
    if (config.src !== this.config.src) {
      this.loadImage();
    }
  }

  private loadImage() {
    if (!this.config.src) {
      this.image = null;
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.image = img;
    };
    img.src = this.config.src;
  }

  render(ctx: CanvasRenderingContext2D, data: Float32Array) {
    if (!this.image) return;

    const { width, height } = ctx.canvas;
    const { x, y, scale, rotation, borderRadius, shadow, animation } = this.config;

    const size = Math.min(width, height) * 0.3 * scale;

    ctx.save();

    if (shadow > 0) {
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = shadow;
    }

    const cx = x + size / 2;
    const cy = y + size / 2;
    ctx.translate(cx, cy);

    if (animation === 'rotate') {
      ctx.rotate(rotation + data[0] * 0.1);
    } else {
      ctx.rotate(rotation);
    }

    const pulseScale = animation === 'pulse' ? 1 + data[0] * 0.05 : 1;
    ctx.scale(pulseScale, pulseScale);

    ctx.beginPath();
    ctx.roundRect(-size / 2, -size / 2, size, size, borderRadius);
    ctx.clip();

    ctx.drawImage(this.image, -size / 2, -size / 2, size, size);

    ctx.restore();
  }
}
