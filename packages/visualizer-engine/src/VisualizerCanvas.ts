import type { VisualizerMode, ThemeColors } from '@spectrum/shared';
import { BarsRenderer } from './renderers/BarsRenderer';
import { CircleRenderer } from './renderers/CircleRenderer';
import { WaveRenderer } from './renderers/WaveRenderer';
import { ParticleRenderer } from './renderers/ParticleRenderer';
import type { Renderer } from './types';

export class VisualizerCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private renderer: Renderer;
  private _colors: ThemeColors;
  private _sensitivity = 1;
  private _smoothing = 0.3;
  private previousData: Float32Array = new Float32Array(0);

  constructor(canvas: HTMLCanvasElement, colors: ThemeColors) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this._colors = colors;
    this.renderer = new BarsRenderer();
  }

  setMode(mode: VisualizerMode) {
    switch (mode) {
      case 'bars':
        this.renderer = new BarsRenderer();
        break;
      case 'circle':
        this.renderer = new CircleRenderer();
        break;
      case 'wave':
        this.renderer = new WaveRenderer();
        break;
      case 'particles':
        this.renderer = new ParticleRenderer();
        break;
    }
  }

  set colors(colors: ThemeColors) {
    this._colors = colors;
  }

  set sensitivity(value: number) {
    this._sensitivity = value;
  }

  set smoothing(value: number) {
    this._smoothing = value;
  }

  render(data: Float32Array) {
    if (this.previousData.length !== data.length) {
      this.previousData = new Float32Array(data.length);
    }

    const scaled = data.map((v) => v * this._sensitivity);

    const smoothed = new Float32Array(scaled.length);
    for (let i = 0; i < scaled.length; i++) {
      smoothed[i] = this.previousData[i] * this._smoothing + scaled[i] * (1 - this._smoothing);
    }
    this.previousData = smoothed;

    this.renderer.render(this.ctx, smoothed, {
      width: this.canvas.width,
      height: this.canvas.height,
      colors: this._colors,
      sensitivity: this._sensitivity,
    });
  }

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  dispose() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
