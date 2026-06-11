export interface Layer {
  render(ctx: CanvasRenderingContext2D, data: Float32Array): void;
}

export class Compositor {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private _layers: Layer[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  get layers(): Layer[] {
    return [...this._layers];
  }

  setLayers(layers: Layer[]) {
    this._layers = layers;
  }

  addLayer(layer: Layer) {
    this._layers.push(layer);
  }

  removeLayer(layer: Layer) {
    this._layers = this._layers.filter((l) => l !== layer);
  }

  render(data: Float32Array) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const layer of this._layers) {
      layer.render(this.ctx, data);
    }
  }

  get canvasElement(): HTMLCanvasElement {
    return this.canvas;
  }

  resize(width: number, height: number) {
    this.canvas.width = width;
    this.canvas.height = height;
  }

  dispose() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this._layers = [];
  }
}
