import type { ThemeColors } from '@spectrum/shared';

export interface RendererConfig {
  width: number;
  height: number;
  colors: ThemeColors;
  sensitivity: number;
}

export interface Renderer {
  render(ctx: CanvasRenderingContext2D, data: Float32Array, config: RendererConfig): void;
}
