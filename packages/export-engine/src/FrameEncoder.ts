export class FrameEncoder {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(width: number, height: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext('2d')!;
  }

  get context(): CanvasRenderingContext2D {
    return this.ctx;
  }

  async encodeFrame(): Promise<Blob> {
    const dataUrl = this.canvas.toDataURL('image/png');
    const resp = await fetch(dataUrl);
    return resp.blob();
  }

  async encodeFrameToBuffer(): Promise<ArrayBuffer> {
    const blob = await this.encodeFrame();
    return blob.arrayBuffer();
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  dispose() {
    this.clear();
  }
}
