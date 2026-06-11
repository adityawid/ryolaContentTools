import type { Layer } from '../Compositor';
import type { BackgroundConfig } from '@spectrum/shared';

export class BackgroundLayer implements Layer {
  private config: BackgroundConfig;

  constructor(config: BackgroundConfig) {
    this.config = config;
  }

  update(config: BackgroundConfig) {
    this.config = config;
  }

  render(ctx: CanvasRenderingContext2D, _data: Float32Array) {
    const { width, height } = ctx.canvas;

    switch (this.config.type) {
      case 'solid':
        ctx.fillStyle = this.config.value;
        ctx.fillRect(0, 0, width, height);
        break;

      case 'gradient':
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, this.config.gradientStart || this.config.value);
        gradient.addColorStop(1, this.config.gradientEnd || this.config.value);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        break;

      case 'image': {
        const img = new Image();
        img.src = this.config.value;
        if (img.complete) {
          ctx.drawImage(img, 0, 0, width, height);
        }
        break;
      }
    }
  }
}
