import { EQUALIZER_PRESETS } from '@spectrum/shared';
import type { EqualizerBand } from '@spectrum/shared';

export type EqualizerPreset = keyof typeof EQUALIZER_PRESETS;

export class Equalizer {
  private audioContext: AudioContext;
  private input: GainNode;
  private output: GainNode;
  private filters: BiquadFilterNode[] = [];
  private _bands: EqualizerBand[];

  constructor(audioContext: AudioContext, bands: EqualizerBand[]) {
    this.audioContext = audioContext;
    this._bands = bands.map((b) => ({ ...b }));
    this.input = audioContext.createGain();
    this.output = audioContext.createGain();

    this.buildFilters();
  }

  private buildFilters() {
    this.filters = this._bands.map((band) => {
      const filter = this.audioContext.createBiquadFilter();
      filter.type = 'peaking';
      filter.frequency.value = band.frequency;
      filter.gain.value = band.gain;
      filter.Q.value = 1;
      return filter;
    });

    this.input.disconnect();
    this.filters.forEach((f) => f.disconnect());

    this.input.connect(this.filters[0]);
    for (let i = 0; i < this.filters.length - 1; i++) {
      this.filters[i].connect(this.filters[i + 1]);
    }
    this.filters[this.filters.length - 1].connect(this.output);
  }

  get bands(): EqualizerBand[] {
    return this._bands.map((b) => ({ ...b }));
  }

  setBand(index: number, gain: number) {
    if (index >= 0 && index < this._bands.length) {
      const clamped = Math.max(-12, Math.min(12, gain));
      this._bands[index].gain = clamped;
      this.filters[index].gain.value = clamped;
    }
  }

  applyPreset(name: EqualizerPreset) {
    const preset = EQUALIZER_PRESETS[name];
    if (!preset) return;
    preset.forEach((band, i) => {
      if (i < this._bands.length) {
        this._bands[i].gain = band.gain;
        this.filters[i].gain.value = band.gain;
      }
    });
  }

  connect(source: AudioNode): AudioNode {
    source.connect(this.input);
    return this.output;
  }

  disconnect() {
    this.input.disconnect();
    this.filters.forEach((f) => f.disconnect());
    this.output.disconnect();
  }
}
