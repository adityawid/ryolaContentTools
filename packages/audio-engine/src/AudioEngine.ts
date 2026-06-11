import { Equalizer } from './Equalizer';

export interface AudioEngineState {
  isPlaying: boolean;
  isPaused: boolean;
  duration: number;
  currentTime: number;
  volume: number;
  isMuted: boolean;
  isLooping: boolean;
}

type StateListener = (state: AudioEngineState) => void;

export class AudioEngine {
  private audioContext: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private _analyserNode: AnalyserNode | null = null;
  private audioBuffer: AudioBuffer | null = null;
  private equalizer: Equalizer | null = null;
  private _startTime = 0;
  private _pauseOffset = 0;
  private _rafId: number | null = null;
  private _listeners: StateListener[] = [];
  private _state: AudioEngineState = {
    isPlaying: false,
    isPaused: false,
    duration: 0,
    currentTime: 0,
    volume: 1,
    isMuted: false,
    isLooping: false,
  };

  private get context(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    return this.audioContext;
  }

  get state(): AudioEngineState {
    return { ...this._state };
  }

  subscribe(listener: StateListener): () => void {
    this._listeners.push(listener);
    listener(this._state);
    return () => {
      this._listeners = this._listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this._listeners.forEach((l) => l(this._state));
  }

  private updateState(partial: Partial<AudioEngineState>) {
    Object.assign(this._state, partial);
    this.notify();
  }

  get decodedBuffer(): AudioBuffer | null {
    return this.audioBuffer;
  }

  async loadFile(file: File | ArrayBuffer): Promise<void> {
    const arrayBuffer = file instanceof File ? await file.arrayBuffer() : file;
    this.audioBuffer = await this.context.decodeAudioData(arrayBuffer);
    this.updateState({ duration: this.audioBuffer.duration });
  }

  private createSource() {
    if (!this.audioBuffer) return;
    this.source = this.context.createBufferSource();
    this.source.buffer = this.audioBuffer;
    this.source.loop = this._state.isLooping;

    this.gainNode = this.context.createGain();
    this.gainNode.gain.value = this._state.isMuted ? 0 : this._state.volume;

    this._analyserNode = this.context.createAnalyser();
    this._analyserNode.fftSize = 256;

    let eqOut: AudioNode = this.source;
    if (this.equalizer) {
      eqOut = this.equalizer.connect(eqOut);
    }
    eqOut.connect(this.gainNode);
    this.gainNode.connect(this._analyserNode);
    this._analyserNode.connect(this.context.destination);
  }

  play() {
    if (this._state.isPlaying && !this._state.isPaused) return;

    if (this._state.isPaused) {
      this.context.resume();
      this._startTime = this.context.currentTime - this._pauseOffset;
      this.updateState({ isPaused: false });
      this.startTimer();
      return;
    }

    if (this._state.isPlaying) return;

    this.createSource();
    this.source!.start(0, this._pauseOffset);
    this._startTime = this.context.currentTime - this._pauseOffset;
    this.updateState({ isPlaying: true, isPaused: false });
    this.startTimer();
  }

  pause() {
    if (!this._state.isPlaying || this._state.isPaused) return;
    this.context.suspend();
    this._pauseOffset = this._state.currentTime;
    this.updateState({ isPaused: true });
    this.stopTimer();
  }

  stop() {
    if (this.source) {
      try {
        this.source.stop();
      } catch {}
      this.source = null;
    }
    this._pauseOffset = 0;
    this.updateState({ isPlaying: false, isPaused: false, currentTime: 0 });
    this.stopTimer();
  }

  seek(time: number) {
    if (!this.audioBuffer) return;
    const clampedTime = Math.max(0, Math.min(time, this.audioBuffer.duration));
    this._pauseOffset = clampedTime;

    if (this._state.isPlaying) {
      const wasPlaying = this._state.isPlaying;
      const wasPaused = this._state.isPaused;
      if (this.source) {
        try {
          this.source.stop();
        } catch {}
      }
      if (wasPlaying && !wasPaused) {
        this.createSource();
        this.source!.start(0, clampedTime);
        this._startTime = this.context.currentTime - clampedTime;
      }
    }

    this.updateState({ currentTime: clampedTime });
  }

  setVolume(volume: number) {
    const clamped = Math.max(0, Math.min(1, volume));
    this.updateState({ volume: clamped });
    if (this.gainNode && !this._state.isMuted) {
      this.gainNode.gain.value = clamped;
    }
  }

  setMuted(muted: boolean) {
    this.updateState({ isMuted: muted });
    if (this.gainNode) {
      this.gainNode.gain.value = muted ? 0 : this._state.volume;
    }
  }

  setLooping(loop: boolean) {
    this.updateState({ isLooping: loop });
    if (this.source) {
      this.source.loop = loop;
    }
  }

  get analyserNode(): AnalyserNode | null {
    return this._analyserNode;
  }

  createEqualizer(bands: { frequency: number; gain: number }[]) {
    this.equalizer = new Equalizer(this.context, bands);
  }

  setEqualizerBand(index: number, gain: number) {
    this.equalizer?.setBand(index, gain);
  }

  applyEqualizerPreset(name: string) {
    this.equalizer?.applyPreset(name as any);
  }

  getEqualizerBands(): { frequency: number; gain: number }[] {
    return this.equalizer?.bands ?? [];
  }

  getAnalyserData(): { frequency: Uint8Array; waveform: Uint8Array } {
    if (!this._analyserNode) {
      return { frequency: new Uint8Array(128), waveform: new Uint8Array(128) };
    }
    const frequency = new Uint8Array(this._analyserNode.frequencyBinCount);
    const waveform = new Uint8Array(this._analyserNode.frequencyBinCount);
    this._analyserNode.getByteFrequencyData(frequency);
    this._analyserNode.getByteWaveform(waveform);
    return { frequency, waveform };
  }

  private startTimer() {
    this.stopTimer();
    const tick = () => {
      if (this._state.isPlaying && !this._state.isPaused) {
        const currentTime = this.context.currentTime - this._startTime;
        this.updateState({ currentTime });

        if (this.audioBuffer && currentTime >= this.audioBuffer.duration) {
          if (!this._state.isLooping) {
            this.stop();
          }
          return;
        }
        this._rafId = requestAnimationFrame(tick);
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  private stopTimer() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  dispose() {
    this.stop();
    this.audioContext?.close();
    this.audioContext = null;
    this._listeners = [];
  }
}
