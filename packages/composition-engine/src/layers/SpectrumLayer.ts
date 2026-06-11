import { VisualizerCanvas } from '@spectrum/visualizer-engine';
import type { Layer } from '../Compositor';
import type { VisualizerMode, ThemeColors } from '@spectrum/shared';

export class SpectrumLayer implements Layer {
  private visualizer: VisualizerCanvas;
  private offscreen: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, colors: ThemeColors) {
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = canvas.width;
    this.offscreen.height = canvas.height;
    this.visualizer = new VisualizerCanvas(this.offscreen, colors);
  }

  setMode(mode: VisualizerMode) {
    this.visualizer.setMode(mode);
  }

  setColors(colors: ThemeColors) {
    this.visualizer.colors = colors;
  }

  setSensitivity(value: number) {
    this.visualizer.sensitivity = value;
  }

  render(ctx: CanvasRenderingContext2D, data: Float32Array) {
    this.visualizer.render(data);
    ctx.drawImage(this.offscreen, 0, 0);
  }

  resize(width: number, height: number) {
    this.offscreen.width = width;
    this.offscreen.height = height;
    this.visualizer.resize(width, height);
  }
}
