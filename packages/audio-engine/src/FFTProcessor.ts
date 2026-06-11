export interface FFTData {
  frequencies: Float32Array;
  waveform: Float32Array;
  bands: Float32Array;
}

export class FFTProcessor {
  private _barCount: number;

  constructor(barCount = 64) {
    this._barCount = barCount;
  }

  set barCount(count: number) {
    this._barCount = count;
  }

  process(frequencyData: Uint8Array, sensitivity = 1): Float32Array {
    const len = frequencyData.length;
    const output = new Float32Array(this._barCount);

    const binSize = len / this._barCount;

    for (let i = 0; i < this._barCount; i++) {
      const start = Math.floor(i * binSize);
      const end = Math.floor((i + 1) * binSize);
      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += frequencyData[j] / 255;
      }
      output[i] = (sum / (end - start)) * sensitivity;
    }

    return output;
  }

  smooth(
    current: Float32Array,
    previous: Float32Array,
    factor = 0.3,
  ): Float32Array {
    const output = new Float32Array(current.length);
    for (let i = 0; i < current.length; i++) {
      output[i] = previous[i] * factor + current[i] * (1 - factor);
    }
    return output;
  }
}
