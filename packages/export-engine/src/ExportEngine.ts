import { OfflineRenderer } from './OfflineRenderer';
import { FrameEncoder } from './FrameEncoder';
import type { Compositor } from '@spectrum/composition-engine';
import { EXPORT_RESOLUTIONS } from '@spectrum/shared';
import type { ExportSettings } from '@spectrum/shared';
import { FPS } from '@spectrum/shared';

type ProgressCallback = (progress: number, stage: string) => void;

export class ExportEngine {
  private offlineRenderer: OfflineRenderer;
  private compositor: Compositor | null = null;

  constructor(barCount = 64) {
    this.offlineRenderer = new OfflineRenderer(barCount);
  }

  setCompositor(compositor: Compositor) {
    this.compositor = compositor;
  }

  abort() {
    this.offlineRenderer.abort();
  }

  async export(
    audioBuffer: AudioBuffer,
    settings: ExportSettings,
    onProgress?: ProgressCallback,
  ): Promise<Blob | null> {
    const resolution = EXPORT_RESOLUTIONS[settings.resolution];

    if (this.compositor) {
      this.compositor.resize(resolution.width, resolution.height);
    }

    onProgress?.(0, 'Capturing audio');
    const frameData: Float32Array[] = [];

    await this.offlineRenderer.processAudio(
      audioBuffer,
      (frame) => {
        frameData.push(frame.data);
      },
      (p) => onProgress?.(p, 'Capturing audio'),
    );

    onProgress?.(0, 'Rendering frames');
    const frameEncoder = new FrameEncoder(resolution.width, resolution.height);
    const bitmaps: ImageBitmap[] = [];

    for (let i = 0; i < frameData.length; i++) {
      frameEncoder.clear();

      if (this.compositor) {
        this.compositor.render(frameData[i]);
        frameEncoder.context.drawImage(this.compositor.canvasElement, 0, 0);
      }

      const blob = await frameEncoder.encodeFrame();
      const bitmap = await createImageBitmap(blob);
      bitmaps.push(bitmap);

      const pct = ((i + 1) / frameData.length) * 100;
      onProgress?.(Math.round(pct), 'Rendering frames');
    }

    onProgress?.(100, 'Encoding video');
    return this.encodeVideo(bitmaps, resolution);
  }

  private async encodeVideo(bitmaps: ImageBitmap[], resolution: { width: number; height: number }): Promise<Blob> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    canvas.width = resolution.width;
    canvas.height = resolution.height;

    const stream = canvas.captureStream(FPS);
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/mp4',
      videoBitsPerSecond: 8000000,
    });

    const chunks: Blob[] = [];
    mediaRecorder.ondataavailable = (e) => chunks.push(e.data);

    return new Promise((resolve) => {
      mediaRecorder.onstop = () => {
        bitmaps.forEach((b) => b.close());
        resolve(new Blob(chunks, { type: 'video/mp4' }));
      };

      mediaRecorder.start();

      const frameDuration = 1000 / FPS;
      let i = 0;
      let lastTime = performance.now();
      let accumulated = 0;

      const tick = (now: number) => {
        accumulated += now - lastTime;
        lastTime = now;

        if (accumulated >= frameDuration && i < bitmaps.length) {
          ctx.drawImage(bitmaps[i], 0, 0);
          accumulated -= frameDuration;
          i++;
        }

        if (i >= bitmaps.length) {
          mediaRecorder.stop();
          return;
        }

        requestAnimationFrame(tick);
      };

      requestAnimationFrame(tick);
    });
  }

  dispose() {
    this.offlineRenderer.dispose();
  }
}
