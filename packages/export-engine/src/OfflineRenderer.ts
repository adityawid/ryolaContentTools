import { FFTProcessor } from '@spectrum/audio-engine';
import { FPS } from '@spectrum/shared';

export interface FrameData {
  frameIndex: number;
  data: Float32Array;
}

export class OfflineRenderer {
  private fftProcessor: FFTProcessor;
  private _abort = false;

  constructor(barCount = 64) {
    this.fftProcessor = new FFTProcessor(barCount);
  }

  abort() {
    this._abort = true;
  }

  async processAudio(
    audioBuffer: AudioBuffer,
    onFrame: (frame: FrameData) => void,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    this._abort = false;

    const ctx = new AudioContext();
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    source.connect(analyser);
    analyser.connect(gain);
    gain.connect(ctx.destination);

    const totalFrames = Math.floor(audioBuffer.duration * FPS);
    const frameDuration = 1000 / FPS;
    const freqData = new Uint8Array(analyser.frequencyBinCount);
    let prevData = new Float32Array(this.fftProcessor['_barCount']);
    let frameIndex = 0;

    source.start(0);

    return new Promise((resolve) => {
      let lastTime = performance.now();
      let accumulated = 0;

      const tick = (now: number) => {
        if (this._abort) {
          cleanup();
          resolve();
          return;
        }

        const delta = now - lastTime;
        lastTime = now;
        accumulated += delta;

        while (accumulated >= frameDuration && frameIndex < totalFrames) {
          accumulated -= frameDuration;

          analyser.getByteFrequencyData(freqData);
          const processed = this.fftProcessor.process(freqData, 1);
          const smoothed = this.fftProcessor.smooth(processed, prevData, 0.3);
          prevData = smoothed;

          onFrame({ frameIndex, data: smoothed });
          frameIndex++;

          onProgress?.(Math.min((frameIndex / totalFrames) * 100, 99));
        }

        if (frameIndex >= totalFrames) {
          cleanup();
          resolve();
          return;
        }

        requestAnimationFrame(tick);
      };

      const cleanup = () => {
        try { source.stop(); } catch {}
        ctx.close();
      };

      requestAnimationFrame(tick);
    });
  }

  dispose() {
    this._abort = true;
  }
}
